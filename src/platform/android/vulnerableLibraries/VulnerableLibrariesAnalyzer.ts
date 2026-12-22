import {
  PermissionData,
  DependencyReport,
  OwaspSeverity,
} from '@/types/global';
import { PermissionStatus } from '@/types/enums';
import { LIBRARIES_WITH_VULNERABILITIES } from '@/rules/libraryVulnerabilityRules';
import { getPackageDependencies } from '@/utils/packageJson';
import { isVersionInRange } from '@/utils/version';
import { AuditOptions } from '@/types/audit';

const vulnerableLibrariesAnalyze = async (
  currentPath: string,
  options?: Pick<AuditOptions, 'includeDevDependencies'>
): Promise<PermissionData[]> => {
  const report: DependencyReport[] = [];

  const packageDependencies = await getPackageDependencies(
    currentPath,
    options?.includeDevDependencies
  );

  for (const library of LIBRARIES_WITH_VULNERABILITIES) {
    const version = packageDependencies[library.package];
    if (
      version &&
      isVersionInRange(version, library.minVersion, library.maxVersion)
    ) {
      report.push({
        library: library.package,
        version,
        description: library.description,
        vulnId: library.vulnId,
        severity: library.severity,
        // Supply-chain findings are reported under M2, as defined by the
        // study's baseline and reporting taxonomy.
        owaspCategory: 'M2',
        url: library.url,
      });
    }
  }

  // Each dependency is an independent M2 finding. This preserves the unit of
  // analysis used by the thesis baseline and prevents the PDF score from
  // collapsing multiple vulnerable dependencies into one item.
  return report.map(library => ({
    numLine: null,
    status: PermissionStatus.ERROR,
    permission: `Librería vulnerable: ${library.library}`,
    severity: library.severity as OwaspSeverity,
    message: library.description,
    owaspCategory: 'M2',
    nameFile: 'package.json',
    libraryReports: [library],
  }));
};

export default vulnerableLibrariesAnalyze;
