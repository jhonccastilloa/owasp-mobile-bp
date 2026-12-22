import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import androidSSLPinningAnalyze from '@/platform/android/androidSSLPinning/androidSSLPinningAnalyzer';
import buildGradleAnalyze from '@/platform/android/buildGradle/buildGradleAnalyzer';
import buildGradleFix from '@/platform/android/buildGradle/buildGradleFixer';
import {
  getMergedApplicationAttribute,
  loadAndroidVariantContext,
  resolveAndroidVariants,
} from '@/platform/android/context/androidVariantContext';
import javaLogsAnalyze from '@/platform/android/javaLogs/javaLogsAnalyzer';
import tabjackingAnalyze from '@/platform/android/tabjacking/tabjackingAnalyzer';
import vulnerableLibrariesAnalyze from '@/platform/android/vulnerableLibraries/VulnerableLibrariesAnalyzer';
import {
  ANDROID_ATTRIBUTES_RULES,
  ANDROID_PERMISSION_RULES,
  NETWORK_SECURITY_CONFIG_RULES,
} from '@/rules';
import { LIBRARIES_WITH_VULNERABILITIES } from '@/rules/libraryVulnerabilityRules';
import { PermissionStatus } from '@/types/enums';
import { PermissionData } from '@/types/global';
import { resolveAuditOptions } from '@/utils/auditOptions';
import transformDataForPdf from '@/utils/pdf/transformDataForPdf';

const scoreItems = (
  owaspCategory: PermissionData['owaspCategory'],
  ...statuses: PermissionStatus[]
): PermissionData[] =>
  statuses.map((status, index) => ({
    permission: `control-${index + 1}`,
    owaspCategory,
    status,
    severity: 'E',
    message: '',
    numLine: null,
  }));

const testScore = () => {
  const { OK, ERROR, WARNING, NOT_FOUND, DUPLICATE } = PermissionStatus;
  const mixed = transformDataForPdf([
    ...scoreItems('M5', OK, OK, ERROR),
    ...scoreItems('M8', OK, OK, WARNING, NOT_FOUND),
  ]);
  assert.equal(mixed.owasp.M5.percentageJustified, 2 / 3);
  assert.equal(mixed.owasp.M5.percentageJustifiedLabel, '66.67%');
  assert.equal(mixed.owasp.M8.percentageJustified, 1 / 2);
  assert.equal(mixed.percentage, (2 / 3 + 1 / 2) / 2);
  assert.equal(mixed.percentageLabel, '58.33%');
  assert.equal(mixed.status, 'Rejected');
  assert.deepEqual(Object.keys(mixed.owasp), ['M5', 'M8']);

  const compliant = transformDataForPdf([
    ...scoreItems('M5', OK, OK),
    ...scoreItems('M8', OK),
  ]);
  assert.equal(compliant.percentageLabel, '100%');
  assert.equal(compliant.status, 'Passed');

  const duplicate = transformDataForPdf(scoreItems('M6', OK, DUPLICATE));
  assert.equal(duplicate.percentageLabel, '50%');
  assert.equal(duplicate.status, 'Rejected');

  const nearPerfect = transformDataForPdf([
    ...scoreItems('M5', ...Array<PermissionStatus>(10_000).fill(OK), ERROR),
    ...scoreItems('M8', OK),
  ]);
  assert.equal(nearPerfect.percentageLabel, '>99.99%');
  assert.equal(nearPerfect.status, 'Rejected');

  const empty = transformDataForPdf([]);
  assert.equal(empty.percentageLabel, 'N/A');
  assert.equal(empty.status, 'Rejected');
};

const main = async () => {
  const baseline = JSON.parse(
    await fs.readFile(
      path.join(process.cwd(), 'baseline', 'tesis-1.0.7.json'),
      'utf8'
    )
  ) as {
    totalRules: number;
    androidTargetSdkVersion: number;
    categoryCounts: Record<string, number>;
    androidControls: Record<string, string[]>;
    libraryRules: string[];
  };

  assert.equal(baseline.totalRules, 71);
  assert.equal(baseline.categoryCounts.M2, 47);
  assert.deepEqual(
    LIBRARIES_WITH_VULNERABILITIES.map(rule => `${rule.package}:${rule.vulnId}`),
    baseline.libraryRules
  );
  testScore();

  const tempProject = await fs.mkdtemp(path.join(os.tmpdir(), 'owasp-bp-test-'));
  try {
    await fs.writeFile(
      path.join(tempProject, 'package.json'),
      JSON.stringify({
        dependencies: {
          'intercom-react-native-example': '1.0.0',
          'intercom-react-native.podspec': '1.0.0',
        },
      })
    );

    const dependencyFindings = await vulnerableLibrariesAnalyze(tempProject);
    assert.equal(dependencyFindings.length, 2);
    assert.ok(dependencyFindings.every(finding => finding.owaspCategory === 'M2'));
    assert.ok(
      dependencyFindings.every(
        finding =>
          finding.libraryReports?.length === 1 &&
          finding.libraryReports[0].owaspCategory === 'M2'
      )
    );

    const mainSource = path.join(tempProject, 'android', 'app', 'src', 'main');
    const releaseSource = path.join(tempProject, 'android', 'app', 'src', 'release');
    await fs.mkdir(mainSource, { recursive: true });
    await fs.mkdir(releaseSource, { recursive: true });
    await fs.writeFile(
      path.join(mainSource, 'AndroidManifest.xml'),
      '<manifest><application android:allowBackup="false" /></manifest>'
    );
    await fs.writeFile(
      path.join(releaseSource, 'AndroidManifest.xml'),
      '<manifest><application android:allowBackup="true" /></manifest>'
    );
    await fs.writeFile(
      path.join(tempProject, 'android', 'app', 'build.gradle.kts'),
      'minSdk = 27\ncompileSdk = 35\ntargetSdk = 35\nbuildToolsVersion = "35.0.0"\n'
    );

    assert.deepEqual(await resolveAndroidVariants(tempProject), ['main', 'release']);
    const releaseContext = await loadAndroidVariantContext(tempProject, 'release');
    assert.equal(
      getMergedApplicationAttribute(releaseContext, 'android:allowBackup')?.value,
      'true'
    );

    assert.equal(baseline.androidTargetSdkVersion, 35);
    const auditOptions = await resolveAuditOptions(tempProject);
    assert.equal(auditOptions.androidTargetSdkVersion, baseline.androidTargetSdkVersion);

    const gradleFindings = await buildGradleAnalyze(tempProject);
    assert.equal(gradleFindings.length, 4);
    assert.ok(gradleFindings.every(finding => finding.status === PermissionStatus.OK));
    const customSdkFindings = await buildGradleAnalyze(tempProject, 36);
    assert.equal(
      customSdkFindings.filter(finding => finding.status === PermissionStatus.WARNING).length,
      3
    );

    const standaloneFindings = await Promise.all([
      androidSSLPinningAnalyze(tempProject),
      javaLogsAnalyze(tempProject),
      tabjackingAnalyze(tempProject),
    ]);
    const androidRules: Record<string, Pick<PermissionData, 'owaspCategory'>> = {
      ...ANDROID_PERMISSION_RULES,
      ...ANDROID_ATTRIBUTES_RULES,
      ...NETWORK_SECURITY_CONFIG_RULES,
      ...Object.fromEntries(
        [...gradleFindings, ...standaloneFindings]
          .filter(finding => finding !== null)
          .map(finding => [finding.permission, finding])
      ),
    };

    const actualCounts: Record<string, number> = Object.fromEntries(
      Object.keys(baseline.categoryCounts).map(category => [category, 0])
    );
    actualCounts.M2 = LIBRARIES_WITH_VULNERABILITIES.length;
    for (const [category, controls] of Object.entries(baseline.androidControls)) {
      for (const control of controls) {
        const rule = androidRules[control];
        assert.equal(rule?.owaspCategory, category, control);
        actualCounts[category]++;
      }
    }
    assert.deepEqual(actualCounts, baseline.categoryCounts);
    assert.equal(
      Object.values(actualCounts).reduce((total, count) => total + count, 0),
      baseline.totalRules
    );

    const gradlePath = path.join(tempProject, 'android', 'build.gradle');
    await fs.writeFile(
      gradlePath,
      'ext {\n  minSdkVersion = 27\n  compileSdkVersion = 34\n' +
        '  targetSdkVersion = 34\n  buildToolsVersion = "34.0.0"\n}\n'
    );
    await buildGradleFix(tempProject);
    const fixedGradle = await fs.readFile(gradlePath, 'utf8');
    assert.match(fixedGradle, /compileSdkVersion = 35/);
    assert.match(fixedGradle, /targetSdkVersion = 35/);
    assert.match(fixedGradle, /buildToolsVersion = "35\.0\.0"/);
  } finally {
    await fs.rm(tempProject, { recursive: true, force: true });
  }

  console.log('Thesis baseline alignment tests passed.');
};

main().catch(error => {
  console.error(error);
  process.exit(1);
});
