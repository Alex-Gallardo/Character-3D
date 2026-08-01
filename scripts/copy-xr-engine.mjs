import { copyFile, mkdir } from "node:fs/promises";
import { join } from "node:path";

const source = join(
  process.cwd(),
  "node_modules",
  "@8thwall",
  "engine-binary",
  "dist"
);
const destination = join(process.cwd(), "public", "vendor", "8thwall");

await mkdir(join(destination, "resources"), { recursive: true });

await Promise.all([
  copyFile(join(source, "xr.js"), join(destination, "xr.js")),
  copyFile(join(source, "xr-slam.js"), join(destination, "xr-slam.js")),
  copyFile(join(source, "LICENSE"), join(destination, "LICENSE")),
  copyFile(
    join(source, "resources", "powered-by.svg"),
    join(destination, "resources", "powered-by.svg")
  ),
]);
