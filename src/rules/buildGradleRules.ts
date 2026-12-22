import { GeneralPermission } from '../types/global';

export const DEFAULT_ANDROID_TARGET_SDK_VERSION = 35;

export const BUILD_GRADLE_RULES: Record<string, GeneralPermission> = {
  minSdkVersion: {
    values: ['27'],
    strategy: 'min',
    severity: 'W',
    message:
      'Se usa una versión mínima segura para evitar vulnerabilidades obsoletas en minSdkVersion.',
    owaspCategory: 'M8',
  },
  compileSdkVersion: {
    values: [String(DEFAULT_ANDROID_TARGET_SDK_VERSION)],
    strategy: 'min',
    severity: 'W',
    message:
      'La app se compila con la última versión del SDK en compileSdkVersion, maximizando la seguridad.',
    owaspCategory: 'M8',
  },
  targetSdkVersion: {
    values: [String(DEFAULT_ANDROID_TARGET_SDK_VERSION)],
    strategy: 'min',
    severity: 'W',
    message:
      'La app se compila con la última versión del SDK en targetSdkVersion, maximizando la seguridad.',
    owaspCategory: 'M8',
  },
  buildToolsVersion: {
    values: [`${DEFAULT_ANDROID_TARGET_SDK_VERSION}.0.0`],
    strategy: 'min',
    severity: 'W',
    message:
      'La app se compila con la última versión del SDK en buildToolsVersion, maximizando la seguridad.',
    owaspCategory: 'M8',
  },
};

export const getBuildGradleRules = (
  targetSdkVersion = DEFAULT_ANDROID_TARGET_SDK_VERSION
): Record<string, GeneralPermission> => {
  const sdkValue = String(targetSdkVersion);
  return {
    ...BUILD_GRADLE_RULES,
    compileSdkVersion: {
      ...BUILD_GRADLE_RULES.compileSdkVersion,
      values: [sdkValue],
    },
    targetSdkVersion: {
      ...BUILD_GRADLE_RULES.targetSdkVersion,
      values: [sdkValue],
    },
    buildToolsVersion: {
      ...BUILD_GRADLE_RULES.buildToolsVersion,
      values: [`${sdkValue}.0.0`],
    },
  };
};
