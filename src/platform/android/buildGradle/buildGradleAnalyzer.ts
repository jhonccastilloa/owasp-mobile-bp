import { getBuildGradleRules } from '@/rules/buildGradleRules';
import { PermissionData } from '@/types/global';
import {
  buildGradleFixRegex,
  buildGradleName,
  getAndroidBuildFiles,
  getBuildGradleFile,
} from './buildGradleUtils';
import { PermissionStatus } from '@/types/enums';
import { linesUpToMatch, validateSeverity } from '@/utils/tool';
import { isVersionGreaterOrEqual } from '@/utils/version';

const buildGradleAnalyze = async (
  currentPath: string,
  targetSdkVersion?: number
): Promise<PermissionData[]> => {
  const buildFiles = await getAndroidBuildFiles(currentPath);
  if (buildFiles.length === 0) {
    await getBuildGradleFile(currentPath);
  }
  const findings: PermissionData[] = [];
  for (const [mainKey, rule] of Object.entries(
    getBuildGradleRules(targetSdkVersion)
  )) {
    const regex = buildGradleFixRegex(mainKey);
    let matchData: RegExpExecArray | null;
    const permission: PermissionData = {
      permission: mainKey,
      owaspCategory: rule.owaspCategory,
      severity: rule.severity,
      message: rule.message,
      numLine: null,
      status: PermissionStatus.NOT_FOUND,
      nameFile: buildGradleName,
    };
    const results: PermissionData[] = [];
    for (const buildFile of buildFiles) {
      regex.lastIndex = 0;
      while ((matchData = regex.exec(buildFile.contentWithoutComments)) !== null) {
        const value = matchData[1] ?? matchData[2] ?? '';
        const isValid =
          rule.strategy === 'min'
            ? isVersionGreaterOrEqual(value, rule.values[0])
            : rule.values.includes(value);
        results.push({
          ...permission,
          nameFile: buildFile.fileName,
          numLine: linesUpToMatch(buildFile.contentWithoutComments, matchData.index),
          status:
            results.length >= 1
              ? PermissionStatus.DUPLICATE
              : validateSeverity(rule.severity, isValid),
        });
      }
    }
    findings.push(...(results.length > 0 ? results : [permission]));
  }
  return findings;
};

export default buildGradleAnalyze;
