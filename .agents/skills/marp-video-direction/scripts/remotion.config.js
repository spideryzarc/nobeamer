import {Config} from '@remotion/cli/config';

Config.overrideWebpackConfig((config) => ({
  ...config,
  output: {
    ...config.output,
    assetModuleFilename: 'assets/[name]-[contenthash][ext]',
  },
  resolve: {
    ...config.resolve,
    modules: [process.env.NOBEAMER_VIDEO_MODULES, ...(config.resolve?.modules ?? ['node_modules'])],
  },
}));
