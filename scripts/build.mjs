import { build } from 'esbuild';
await build({ entryPoints: ['src/app.jsx'], bundle: true, minify: true, target: ['es2020'], outfile: 'assets/app.js', loader: { '.html': 'text' }, legalComments: 'inline' });
