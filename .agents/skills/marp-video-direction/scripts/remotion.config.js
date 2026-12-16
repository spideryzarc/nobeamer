import {Config} from '@remotion/cli/config';

Config.overrideWebpackConfig((config) => ({
  ...config,
  resolve: {
    ...config.resolve,
    modules: [process.env.NOBEAMER_VIDEO_MODULES, ...(config.resolve?.modules ?? ['node_modules'])],
  },
}));
