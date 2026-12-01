const path = require('path');
const fs = require('fs');
const webpack = require('webpack');
const pkg = require('./package.json');

// Copy plugin.json (with version/date filled in), the logo and docs into dist.
class CopyPluginAssets {
  apply(compiler) {
    compiler.hooks.afterEmit.tap('CopyPluginAssets', () => {
      const dist = path.resolve(__dirname, 'dist');
      fs.mkdirSync(path.resolve(dist, 'img'), { recursive: true });

      const pluginJson = fs
        .readFileSync(path.resolve(__dirname, 'src', 'plugin.json'), 'utf8')
        .replace('%VERSION%', pkg.version)
        .replace('%TODAY%', new Date().toISOString().slice(0, 10));
      fs.writeFileSync(path.resolve(dist, 'plugin.json'), pluginJson);

      fs.copyFileSync(
        path.resolve(__dirname, 'src', 'img', 'metricq_logo.png'),
        path.resolve(dist, 'img', 'metricq_logo.png')
      );
      for (const file of ['README.md', 'CHANGELOG.md', 'LICENSE']) {
        fs.copyFileSync(path.resolve(__dirname, file), path.resolve(dist, file));
      }
    });
  }
}

// Packages provided by Grafana at runtime; do not bundle them.
// See https://grafana.com/developers/plugin-tools/create-a-plugin/develop-a-plugin/build-a-plugin
const externals = [
  'lodash',
  'jquery',
  'moment',
  'emotion',
  '@emotion/react',
  '@emotion/css',
  'react',
  'react-dom',
  'react-redux',
  'redux',
  'rxjs',
  'react-router',
  'react-router-dom',
  'd3',
  'angular',
  '@grafana/ui',
  '@grafana/runtime',
  '@grafana/data',
  '@grafana/schema',
];

module.exports = (env, argv) => ({
  context: path.resolve(__dirname, 'src'),
  target: 'web',
  entry: { module: './module.ts' },
  devtool: argv.mode === 'production' ? 'source-map' : 'eval-source-map',

  output: {
    clean: true,
    filename: '[name].js',
    path: path.resolve(__dirname, 'dist'),
    library: { type: 'amd' },
  },

  externals,

  module: {
    rules: [
      {
        test: /\.[tj]sx?$/,
        exclude: /node_modules/,
        use: {
          loader: 'swc-loader',
          options: {
            jsc: {
              target: 'es2015',
              parser: { syntax: 'typescript', tsx: true },
              // classic = React.createElement, no react/jsx-runtime needed
              transform: { react: { runtime: 'classic' } },
            },
          },
        },
      },
    ],
  },

  resolve: { extensions: ['.ts', '.tsx', '.js'] },

  plugins: [new webpack.ProvidePlugin({ React: 'react' }), new CopyPluginAssets()],
});
