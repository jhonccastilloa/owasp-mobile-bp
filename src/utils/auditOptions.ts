import { AuditCliOptions, AuditOptions } from '@/types/audit';
import { DEFAULT_ANDROID_TARGET_SDK_VERSION } from '@/rules/buildGradleRules';
import getOwaspBpConfig from './owasp-bp.config';

const DEFAULT_AUDIT_OPTIONS: Omit<AuditOptions, 'projectPath'> = {
  platform: 'all',
  includeDevDependencies: false,
  androidTargetSdkVersion: DEFAULT_ANDROID_TARGET_SDK_VERSION,
};

export const resolveAuditOptions = async (
  projectPath: string,
  cliOptions: AuditCliOptions = {}
): Promise<AuditOptions> => {
  const config = await getOwaspBpConfig(projectPath, true);
  return {
    projectPath,
    platform:
      cliOptions.platform ??
      config?.platforms ??
      DEFAULT_AUDIT_OPTIONS.platform,
    includeDevDependencies:
      cliOptions.includeDevDependencies ??
      config?.includeDevDependencies ??
      DEFAULT_AUDIT_OPTIONS.includeDevDependencies,
    androidTargetSdkVersion:
      cliOptions.androidTargetSdkVersion ??
      config?.androidTargetSdkVersion ??
      DEFAULT_AUDIT_OPTIONS.androidTargetSdkVersion,
  };
};
