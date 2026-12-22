export const openUrl = async (url: string): Promise<void> => {
  try {
    const { default: open } = await import('open');
    await open(url);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    throw new Error(`Failed to open URL: ${url}. Error: ${message}`);
  }
};
