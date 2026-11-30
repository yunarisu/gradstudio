export function getFieldErrors(error, aliases) {
  if (error.status !== 400) return {};

  const fields = {};
  for (const [path, message] of Object.entries(error.fields ?? {})) {
    const match = Object.keys(aliases).find(
      (key) => path === key || path.startsWith(`${key}.`) || path.startsWith(`${key}[`),
    );
    if (match && typeof message === 'string') fields[aliases[match]] = message;
  }
  return fields;
}
