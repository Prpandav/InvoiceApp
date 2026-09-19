export const formatDisplayDate = (isoString: string): string => {
  const date = new Date(isoString);
  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

export const getCurrentISODate = (): string => {
  return new Date().toISOString();
};

