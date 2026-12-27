const path = require("node:path");
const { getDefaultConfig } = require("expo/metro-config");

const app = __dirname;
const root = path.resolve(app, "../..");
const shared = path.join(root, "src");
const shims = path.join(app, "src/shims");

const config = getDefaultConfig(app);

config.watchFolders = [shared];
config.resolver.nodeModulesPaths = [path.join(app, "node_modules")];

/** Webbmoduler som har en egen variant i appen. */
const REPLACED = {
  "lib/platform": "platform",
  "lib/content/bank-cache": "bank-cache",
  "lib/content/bank-source": "bank-source",
  "lib/supabase/config": "supabase-config",
};

config.resolver.resolveRequest = (context, name, platform) => {
  const from = context.originModulePath;
  const fromShared = from.startsWith(shared + path.sep);

  let local = null;
  if (name.startsWith("~/")) return context.resolveRequest(context, path.join(app, "src", name.slice(2)), platform);
  if (name.startsWith("@/")) local = path.join(shared, name.slice(2));
  else if (fromShared && name.startsWith(".")) local = path.resolve(path.dirname(from), name);

  if (local) {
    const key = path.relative(shared, local).split(path.sep).join("/");
    if (REPLACED[key]) return context.resolveRequest(context, path.join(shims, REPLACED[key]), platform);
    return context.resolveRequest(context, local, platform);
  }
  // Delad kod ska använda appens React och Supabase, aldrig webbens.
  if (fromShared) {
    return context.resolveRequest({ ...context, originModulePath: path.join(app, "package.json") }, name, platform);
  }
  return context.resolveRequest(context, name, platform);
};

module.exports = config;
