import { cleanBlockAndLineComment, recuperateComments } from '@/utils/tool';
import fs from 'fs';
import path from 'path';
import { LOGS_JAVA_PATTERNS } from './constants';
import { logger } from '@/utils/logger';

const deleteLogsJava = async (directory: string) => {
  try {
    const files = await fs.promises.readdir(directory);

    const filePromises = files.map(async file => {
      const filePath = path.join(directory, file);
      const stats = await fs.promises.lstat(filePath);

      if (stats.isDirectory()) {
        await deleteLogsJava(filePath);
      } else if (file.endsWith('.java') || file.endsWith('.kt')) {
        const data = await fs.promises.readFile(filePath, 'utf8');
        const { newData, comments } = cleanBlockAndLineComment(data);
        const filteredContent = newData
          .split('\n')
          .filter(
            line => !LOGS_JAVA_PATTERNS.some(pattern => line.includes(pattern))
          )
          .join('\n');
        fs.writeFileSync(
          filePath,
          recuperateComments(filteredContent, comments),
          'utf8'
        );
      }
    });
    await Promise.all(filePromises);
  } catch (err) {
    logger.error(
      `Failed to read directory ${directory}: ${err instanceof Error ? err.message : String(err)}`
    );
  }
};
export default deleteLogsJava;
