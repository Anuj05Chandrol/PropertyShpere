export default [
  {ignores:["**/node_modules/**","**/.next/**","**/.cache/**","**/.tools/**","**/.venv/**","reports/**","evidence/**"]},
  {files:["scripts/**/*.mjs","tests/**/*.mjs","frontend/**/*.mjs","eslint.config.mjs"],rules:{"no-unused-vars":"error","no-unreachable":"error","no-constant-condition":"error","eqeqeq":["error","always",{null:"ignore"}]}}
];
