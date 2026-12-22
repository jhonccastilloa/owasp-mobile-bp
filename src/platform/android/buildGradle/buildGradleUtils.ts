import path from 'path';
import fs from 'fs';
import { cleanBlockAndLineComment } from '@/utils/tool';

export const buildGradleName = 'build.gradle';

export const getBuildGradlePath = (currentPath: string) =>
  path.join(currentPath, 'android', buildGradleName);

export interface AndroidBuildFile {
  filePath: string;
  fileName: string;
  content: string;
  contentWithoutComments: string;
}

const BUILD_FILE_CANDIDATES = [
  'android/build.gradle',
  'android/build.gradle.kts',
  'android/app/build.gradle',
  'android/app/build.gradle.kts',
  'android/gradle/libs.versions.toml',
];

export const getAndroidBuildFiles = async (
  currentPath: string
): Promise<AndroidBuildFile[]> => {
  const files = await Promise.all(
    BUILD_FILE_CANDIDATES.map(async relativePath => {
      const filePath = path.join(currentPath, relativePath);
      try {
        const content = await fs.promises.readFile(filePath, 'utf8');
        return {
          filePath,
          fileName: path.basename(filePath),
          content,
          contentWithoutComments: cleanBlockAndLineComment(content).newData,
        };
      } catch {
        return null;
      }
    })
  );
  return files.filter((file): file is AndroidBuildFile => file !== null);
};

export const getBuildGradleFile = async (currentPath: string) => {
  const buildGradleFilePath = getBuildGradlePath(currentPath);
  const buildGradle = await fs.promises.readFile(buildGradleFilePath, 'utf-8');
  const { comments, newData } = cleanBlockAndLineComment(buildGradle);
  return {
    buildGradle,
    buildGradleNoComment: newData,
    comments,
  };
};

export const buildGradleFixRegex = (mainKey: string) =>
  new RegExp(
    `${
      mainKey === 'compileSdkVersion'
        ? '(?:compileSdkVersion|compileSdk)'
        : mainKey === 'targetSdkVersion'
          ? '(?:targetSdkVersion|targetSdk)'
          : mainKey === 'minSdkVersion'
            ? '(?:minSdkVersion|minSdk)'
            : mainKey
    }\\s*=?\\s*(?:"(\\d+\\.\\d+\\.\\d+)"|(\\d+))`,
    'g'
  );
