## MetricQ Data Source For Grafana

based on [SimpleJson Datasource](https://github.com/grafana/simple-json-datasource), react update based on [Grafana Data Source Plugin Template](https://github.com/grafana/grafana-starter-datasource)

## What is MetricQ Data Source Plugin?

MetricQ Data Source Plugins enables integrating MetricQ with Grafana via [`metricq-grafana`](https://github.com/metricq/metricq-grafana).

## Getting started

This plugins comes with a production build in the `dist/` folder. Just clone it into your Grafana plugins directory.

## Development setup

Requires Node.js 20 or newer.

1. Install dependencies

   ```bash
   npm ci
   ```

2. Build plugin in development mode (watches for changes)

   ```bash
   npm run dev
   ```

3. Build plugin in production mode

   ```bash
   npm run build
   ```

The production build in `dist/` is checked in, so rebuild and commit it after changing the sources.
