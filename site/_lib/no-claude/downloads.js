import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { strToU8, zipSync } from "fflate";
import { licenses, reference } from "./catalog.js";

export async function writeDownloads(directory, siteUrl) {
  const files = {};
  const index = licenses.map(({ text, ...item }) => {
    files[item.file] = strToU8(text);
    return { ...item, url: siteUrl + "/no-claude/#" + item.slug,
      download: siteUrl + "/no-claude/" + item.file };
  });
  files["index.json"] = strToU8(JSON.stringify({ reference, licenses: index }, null, 2) + "\n");
  files["README.md"] = strToU8([
    "# No Claude 许可证库",
    "从下方选择一份英文模板，把 [year] 和 [copyright holder] 换为版权年份和权利人，保存为项目根目录的 LICENSE。请保留已有的第三方声明。",
    "MIT 模板来自 [The Shop 的 MITNC-1.0](" + reference + ")。其余为独立起草的非官方简化版本，采用各自的 LicenseRef 标识。参考名称仅供比对，原许可的例外、兼容列表和升级选项不会自动适用。",
    "各版对 Anthropic 及相关主体保留权利，允许独立用户为自身目的选择工具。详见各文件第 2 节。排除特定主体不符合 [OSI 开源定义第 5 条](https://opensource.org/osd)。",
    "请仅用于有权授权的作品。不能据此限制已按其他条款授出的权利，或向 GPL 等第三方代码单方面附加限制。公有领域类参考项保留版权。模板未经法律审查。",
    ...index.map(item => [
      "## " + item.title + " （参考 " + item.base + "）",
      item.summary,
      "[模板](" + item.file + ") / [原许可 " + item.originalName + "](" + item.source + ") / [用法](" + item.url + ")",
      "    SPDX-License-Identifier: " + item.id,
      "    [" + item.title + "](./LICENSE)"
    ].join("\n\n"))
  ].join("\n\n") + "\n");
  await mkdir(directory, { recursive: true });
  // Stable entry timestamps keep the archive reproducible across builds.
  files["no-claude.zip"] = zipSync(files, { mtime: new Date(2026, 0, 1) });
  await Promise.all(Object.entries(files).map(([name, bytes]) => writeFile(join(directory, name), bytes)));
}
