import _ from 'lodash';

import {
  DataQueryRequest,
  DataQueryResponse,
  DataSourceApi,
  DataSourceInstanceSettings,
  FieldType,
  MetricFindValue,
  TestDataSourceResponse,
  createDataFrame,
} from '@grafana/data';

import { FetchResponse, getBackendSrv, getTemplateSrv } from '@grafana/runtime';
import { lastValueFrom } from 'rxjs';

import { MetricQDataSourceOptions, MetricQQuery } from './types';

export class MetricQDatasource extends DataSourceApi<MetricQQuery, MetricQDataSourceOptions> {
  url?: string;
  withCredentials?: boolean;
  headers: any;

  constructor(instanceSettings: DataSourceInstanceSettings<MetricQDataSourceOptions>) {
    super(instanceSettings);
    this.url = instanceSettings.url;
    this.withCredentials = instanceSettings.withCredentials;
    this.headers = { 'Content-Type': 'application/json' };
    if (typeof instanceSettings.basicAuth === 'string' && instanceSettings.basicAuth.length > 0) {
      this.headers['Authorization'] = instanceSettings.basicAuth;
    }
  }

  async query(options: DataQueryRequest<MetricQQuery>): Promise<DataQueryResponse> {
    let query = this.buildQueryParameters(options);

    query.targets = query.targets.filter((t: MetricQQuery) => !t.hide);

    const response = await this.doRequest<any[]>(this.url + '/query', 'POST', query);
    const data = response.data.map((result: any) => {
      return createDataFrame({
        refId: result.refId,
        name: result.target,
        fields: [
          { name: 'Time', type: FieldType.time, values: result.datapoints.map((point: any) => point[1]) },
          { name: 'Value', type: FieldType.number, values: result.datapoints.map((point: any) => point[0]) },
        ],
        meta: {
          stats: [
            {
              displayName: 'time-measurements-db',
              value: result.time_measurements.db,
            },
            {
              displayName: 'time-measurements-http',
              value: result.time_measurements.http,
            },
          ],
        },
      });
    });

    return { data };
  }

  async metricFindQuery(query: string): Promise<MetricFindValue[]> {
    const interpolated = {
      target: getTemplateSrv().replace(query, undefined, 'regex'),
    };

    return this.mapToTextValue(await this.doRequest(this.url + '/search', 'POST', interpolated));
  }

  async testDatasource(): Promise<TestDataSourceResponse> {
    const response = await this.doRequest(this.url + '/', 'GET');
    if (response.status === 200) {
      return { status: 'success', message: 'Data source is working' };
    }
    return { status: 'error', message: `Unexpected HTTP status ${response.status}` };
  }

  mapToTextValue(result: FetchResponse<any>): MetricFindValue[] {
    return _.map(result.data, (d, i) => {
      if (d && d.text && d.value) {
        return { text: d.text, value: d.value };
      } else if (_.isObject(d)) {
        return { text: d, value: i };
      }
      return { text: d, value: d };
    });
  }

  doRequest<T = any>(url: string, method: string, data?: any): Promise<FetchResponse<T>> {
    return lastValueFrom(
      getBackendSrv().fetch<T>({
        method,
        url,
        data,
        withCredentials: this.withCredentials,
        headers: this.headers,
      })
    );
  }

  buildQueryParameters(options: DataQueryRequest<MetricQQuery>) {
    //remove placeholder targets
    options.targets = _.filter(options.targets, (target: MetricQQuery) => {
      return target.metric !== undefined;
    });

    options.targets = _.map(options.targets, (target: MetricQQuery) => {
      target.name = getTemplateSrv().replace(target.name, options.scopedVars, 'regex');
      target.metric = getTemplateSrv().replace(target.metric, options.scopedVars, 'regex');
      return target;
    });

    return options;
  }
}
