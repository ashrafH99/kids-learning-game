// Lets plain Node scripts import the app's TypeScript server modules (run node with
// --experimental-transform-types): resolves extensionless imports to .ts, "@/..." to src/,
// "next/headers"-style subpaths to their .js file, and stubs "server-only".
import { register } from "node:module";
import { pathToFileURL } from "node:url";
const SRC = pathToFileURL(process.cwd() + "/src/").href;
register("data:text/javascript," + encodeURIComponent(`
  const SRC = ${JSON.stringify(SRC)};
  export async function resolve(spec, ctx, next) {
    if (spec === "server-only") return { url: "data:text/javascript,", shortCircuit: true };
    if (spec.startsWith("@/")) spec = SRC + spec.slice(2);
    try { return await next(spec, ctx); } catch (e) {
      if (/\\.[cm]?[jt]sx?$/.test(spec)) throw e;
      if (spec.startsWith(".") || spec.startsWith("file:")) return next(spec + ".ts", ctx);
      return next(spec + ".js", ctx);
    }
  }`));
