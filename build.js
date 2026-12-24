// Stupid build file because I'm tired of managing a bunch of bs nodejs packages.
import { transform as optimizeCSS } from "lightningcss";
import { copyFile, glob, lstat, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { minify as uglifyJS } from "uglify-js";

async function makeSiteBuild() {
  // remove directory
  await rm("dist", { recursive: true, force: true });
  // move static files
  for await (const item of glob("public/**")) {
    // os agnostic way of removing public/ from all OSes
    const removedPublic = item.replace(/public\/?\\?/, "");
    const finalLocation = path.join("dist", removedPublic);

    // if we're a directory, create the directory
    if ((await lstat(item)).isDirectory()) {
      //console.debug(`Making directory: ${finalLocation}`);
      await mkdir(finalLocation, {recursive: true});
      continue;
    }

    // optimize & copy files
    switch (path.extname(item)) {
      case ".js":
        {
          const jsFile = await readFile(item, {encoding: "utf-8"});
          const {code} = uglifyJS(jsFile);
          //console.debug(`JS: Writing ${code.length} bytes to ${finalLocation}`);
          await writeFile(finalLocation, code);
        }
      break;
      case ".css":
        {
          const cssFile = await readFile(item, {encoding: "utf-8"});
          const {code} = optimizeCSS({code: Buffer.from(cssFile), minify: true, sourceMap: false});
          //console.debug(`CSS: Writing ${finalLocation}`);
          await writeFile(finalLocation, code);
        }
      break;
      default:
        {
          //console.debug(`Copying file: ${finalLocation}`);
          await copyFile(item, finalLocation);
        }
      break;
    }
  }
  // move the asset ignore files because ugh
  await copyFile(path.join("public", ".assetsignore"), path.join("dist", ".assetsignore"));
}

try {
  console.log("Building Site Structure...");
  makeSiteBuild();
  console.log("Complete!");
} catch(ex) {
  console.error(`Encountered error while building site: ${ex}`);
  // make sure to disrupt the process
  throw ex;
}
