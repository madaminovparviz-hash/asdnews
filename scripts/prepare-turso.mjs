// Kept as a fail-closed entry point for stale deployment commands.
throw new Error(
  'Remote migrations are disabled from application scripts. Follow the separate, reviewed database migration procedure in README.md.',
);
