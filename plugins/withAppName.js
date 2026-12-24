/**
 * Config plugin: the name people see is "Escalator", while the project itself
 * stays "Resonus" (Xcode scheme, workflows and upstream merges depend on it).
 */
const { withInfoPlist, withStringsXml, AndroidConfig } = require('expo/config-plugins');

const NAME = 'Escalator';

const ANDROID_STRINGS = {
  app_name: NAME,
  tile_label: NAME,
  widget_idle: `Tap to open ${NAME}`,
  widget_description: `What ${NAME} is playing, with play, pause and skip.`,
};

module.exports = function withAppName(config) {
  config = withInfoPlist(config, (cfg) => {
    cfg.modResults.CFBundleDisplayName = NAME;
    return cfg;
  });
  return withStringsXml(config, (cfg) => {
    for (const [name, value] of Object.entries(ANDROID_STRINGS)) {
      cfg.modResults = AndroidConfig.Strings.setStringItem(
        [{ $: { name }, _: value }],
        cfg.modResults,
      );
    }
    return cfg;
  });
};
