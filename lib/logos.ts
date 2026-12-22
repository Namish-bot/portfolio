import {
  siC, siFastapi, siFlutter, siGit, siJavascript, siOpencv, siPerl, siPhp, siPostgresql, siPython, siPytorch,
} from "simple-icons";

/** 24x24 SVG paths from Simple Icons (CC0). SQL has no official logo, so it gets a plain database symbol. */
export const logos: Record<string, string> = {
  python: siPython.path,
  c: siC.path,
  sql: "M12 1.5c5 0 9 1.4 9 3.2s-4 3.2-9 3.2-9-1.4-9-3.2 4-3.2 9-3.2zM3 7.4c1.7 1.5 5.2 2.3 9 2.3s7.3-.8 9-2.3v4c0 1.8-4 3.200-9 3.200s-9-1.400-9-3.200zM3 14.300c1.700 1.500 5.200 2.300 9 2.300s7.300-.8 9-2.300v4.800c0 1.800-4 3.200-9 3.200s-9-1.400-9-3.200z",
  javascript: siJavascript.path,
  php: siPhp.path,
  perl: siPerl.path,
  pytorch: siPytorch.path,
  opencv: siOpencv.path,
  fastapi: siFastapi.path,
  postgresql: siPostgresql.path,
  flutter: siFlutter.path,
  git: siGit.path,
};
