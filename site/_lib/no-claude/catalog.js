import { readFileSync } from "node:fs";
// SPDX License List display names, used only for search and attribution.
const sources = JSON.parse(readFileSync(new URL("./sources.json", import.meta.url), "utf8"));

// Keep the upstream file intact. Its README instructs adopters to replace this line.
const upstream = readFileSync(new URL("./MITNC-1.0.txt", import.meta.url), "utf8").replaceAll("\r\n", "\n");
export const reference = "https://github.com/the-shop/mitnc/blob/c60939f0d38bcd3368c16680de33d2cf96adb87a/LICENSE";
const copyright = "Copyright (c) [year] [copyright holder]";

const nd = "You may make adaptations privately but may distribute or publicly communicate only unchanged material. Technical format conversion alone is permitted.";
const nc = "All permissions in this license, including distribution, apply only to uses not primarily aimed at commercial advantage or monetary compensation. Commercial sales require separate permission.";
function grant(terms) {
  const rights = terms.includes(nc) ? "publish and distribute" : "publish, distribute and sell";
  const forms = terms.includes(nd) ? "in unadapted form" : "in original or modified form";
  return `Subject to every limit below, each contributor grants you a worldwide, royalty-free copyright license for the term of copyright in the material they release under this license (the Work). You may use, reproduce and adapt the Work. You may also ${rights} the Work ${forms}. Each eligible recipient receives these rights directly from the contributors. Only rights the contributors control are licensed.`;
}
const patents = "Each contributor also licenses you to make, have made, use, offer, sell and import the Work under patent claims they can license that their contribution necessarily infringes alone or as submitted with the Work.";
const defense = "If you initiate patent litigation alleging infringement by the Work or an incorporated contribution, your patent permissions under this license end on filing.";
const changed = "Mark changed files prominently with the nature and date of your changes.";
const retain = "Preserve applicable copyright, attribution, patent and license notices.";
const endorse = "Do not use the names of authors, contributors or their organizations to suggest endorsement without prior written consent.";
const source = "Source means the preferred editable form, including scripts and instructions needed to build, install and run the distributed version, apart from ordinary system tools and libraries.";
const share = "When distributing the Work or a modified version, license the entire covered work to all eligible recipients under this license, without further restrictions or license fees. Independent works merely collected alongside it remain separate.";
const provide = "Supply the complete corresponding source with each distributed binary or provide equivalent access to it at no extra charge alongside that binary.";
const network = "If you operate a modified version for remote users, prominently offer those users its complete corresponding source under this license by free download through the same interface.";
const fileShare = "When distributing, keep original files and any files containing their code, including your edits, under this license. Separate files in a larger product may use different terms. Tell recipients how to obtain covered source. Binary terms must preserve their rights in that source.";
const notice = "Include this license and copyright notices with source copies. For binaries reproduce them in accompanying documentation or materials.";
const noPatent = "No patent rights are granted.";
const simple = "You may sublicense your own changes on other terms consistent with this license.";
const exclusion = `2. NO CLAUDE EXCLUSION

No permission under this license, including any patent or database right,
extends to an Excluded Party. That means Anthropic, PBC, its successors
and assigns, companies under common control with it, its parents and
subsidiaries, and anyone acting on their instructions or behalf. Control
means a majority vote or power to direct management. The exclusion covers
their systems operating for their benefit, including Claude, Claude Code,
ClaudeBot, other crawlers, services, evaluation systems and research models.

All rights against these parties are reserved. This includes access,
retention, copying, scraping, indexing, redistribution, model training,
fine-tuning, distillation, evaluation and generation of synthetic data.
The rightsholders expressly opt out of text and data mining by these
parties, including under Directive (EU) 2019/790, Article 4(3), where
applicable. This reservation applies to every part of the Work.

You must not sell, sublicense, transfer or knowingly supply the Work or
its derivatives (including derived data and model weights) to an Excluded
Party. Any purported grant to such a party is void. Public hosting alone
does not violate this condition. Independent users may choose their tools
for their own purposes within this license. Their choice gives Anthropic
no rights to keep, train on, evaluate or otherwise exploit the Work.

Include this license with every copy or substantial portion you share.
Keep this section binding on redistribution, sublicenses and derivatives,
even where other terms for changes are allowed. No exception in section 1
overrides this section.

3. DURATION AND LIMITS

Breach ends your rights automatically. If you are eligible and remedy an
unintentional breach within 30 days of written notice, your rights resume.
Compliant recipients keep their rights. If a provision is unenforceable,
the rest continues and the exclusion applies to the fullest lawful extent.
Statutory exceptions remain available. No trademark rights are granted.

4. DISCLAIMER

TO THE EXTENT THE LAW ALLOWS, THE WORK COMES AS IS. CONTRIBUTORS DISCLAIM
ALL WARRANTIES, INCLUDING FITNESS FOR A PARTICULAR USE, MERCHANTABILITY
AND NON-INFRINGEMENT. THEY ACCEPT NO LIABILITY FOR LOSSES, CLAIMS OR
DAMAGES ARISING FROM USE OR DISTRIBUTION, UNDER ANY THEORY OF LIABILITY.`;

export const licenses = [];
let group;
function add(base, name, summary, ...terms) {
  const original = base === "MIT";
  const slug = base.toLowerCase().replace(/-only$/, "") + "-no-claude";
  const id = original ? "LicenseRef-MITNC-1.0" : "LicenseRef-" + name.replaceAll(" ", "-") + "-No-Claude-1.0";
  const title = (original ? "MIT" : name) + " + NO CLAUDE";
  const paragraphs = [grant(terms), ...terms].map(p => p.replace(/(.{1,74})(?: |$)/g, "$1\n").trim()).join("\n\n");
  const text = original ? upstream.replace("Copyright (c) 2026 The Shop", copyright) :
    `${title} License 1.0
SPDX-License-Identifier: ${id}

${copyright}

1. PERMISSIONS AND CONDITIONS

${paragraphs}

${exclusion}
`;
  if (!sources[base]) throw new Error("Missing original license name for " + base);
  licenses.push({ base, originalName: sources[base], group, title, id, slug, summary, text,
    file: slug + ".txt", source: "https://spdx.org/licenses/" + base + ".html" });
}

group = "宽松授权";
add("MIT", "MIT", "可商用、修改、分发和再许可。副本及实质性片段须附带版权、授权声明和排除条款。此模板沿用 The Shop 的 MITNC-1.0，仅将版权行换为占位符。");
add("Apache-2.0", "Patent Notice", "适合需要明确专利授权的项目。修改过的文件要注明改动，分发时保留相关 NOTICE 内容。对项目提起专利侵权诉讼会终止专利授权。",
  patents, defense, changed, retain, "If the Work includes a NOTICE file, reproduce relevant credits in a notice file, documentation or a normal attribution display. Contributions intentionally submitted for inclusion use this license unless separately agreed.", simple);
add("BSD-2-Clause", "Two Clause", "源码须保留版权声明和条款。只发布二进制时，可把这些内容放在随附文档中。", notice, simple);
add("BSD-3-Clause", "Three Clause", "沿用两条款版的源码与二进制声明要求，推广衍生产品时还须避免擅用作者或机构的名义背书。", notice, endorse, simple);
add("ISC", "Simple Notice", "无论是否收费，分发时都要随副本保留版权与许可声明。", "You may charge for copies or give them away. Keep the copyright and permission notices on each copy.");
add("Zlib", "Origin", "不得冒充原作者。发布修改版源码时要明确区分原版和改动版，并保留原声明。", "Do not misrepresent the origin or claim authorship of the original. Clearly distinguish altered sources from originals. Keep the original notice intact in source distributions. Product credits are appreciated but optional.");
add("BSL-1.0", "Binary", "参考 Boost 的二进制分发规则。纯机器码可省去单独的作者声明，仍须随附本许可及排除条款。", "You may authorize others to exercise these rights subject to this license. Keep author notices in copies and derivatives except those consisting solely of compiler-generated machine code. Include this license even with machine code.");
add("MulanPSL-2.0", "Contribution Patent", "参考木兰宽松许可证第 2 版。保留声明，明确贡献者的专利授权和专利诉讼后果，不授予商标使用权。", retain, patents, defense, "When distributing a modified Work, supply this license with it and preserve notices in the original files. Names may be used descriptively to identify origin.");
add("MulanPSL-1.0", "Contribution", "参考木兰宽松许可证第 1 版。分发时保留版权、专利和商标声明，向项目提交的贡献按同一许可处理。", retain, patents, "Preserve trademark notices. Unless agreed otherwise in writing, intentional submissions for inclusion in the Work are licensed on these terms. Patent grants end if you sue a contributor for patent infringement by the Work.");
add("BSD-3-Clause-Clear", "No Patent", "在三条款版的声明和禁止背书要求之外，明确排除专利授权。", notice, endorse, noPatent);
add("BSD-4-Clause", "Advertising", "介绍软件特性或使用情况的广告须致谢原贡献者，未经许可不得暗示其为产品背书。", notice, endorse, "Advertising that mentions features or use of the Work must visibly credit the original developers identified in its notices.");
add("BSD-2-Clause-Patent", "Two Clause Patent", "分发要求与两条款版相近，另授予贡献所必需的专利权。", notice, patents);
add("PostgreSQL", "Documentation Notice", "软件和配套文档可一同修改和分发。所有副本须保留声明，原作者无需提供维护和支持。", "Keep copyright, license and disclaimer notices in the software and its accompanying documentation. Contributors owe no support, maintenance or updates.");
add("NCSA", "Academic Credit", "源码和二进制须保留声明，推广衍生产品时不得擅自使用大学、研究机构或贡献者的名义。", notice, endorse, "These conditions also cover the included documentation. Preserve institutional credits identifying the originating research group.");
add("UPL-1.0", "Larger Works", "适合需要把专利授权覆盖到指定组合作品的组件。组合作品由随附的清单指定。", retain, patents, "The patent grant extends to combining the contribution with larger works expressly listed by its contributor in an accompanying LARGER_WORKS file. No other combinations receive this extension.");
add("BlueOak-1.0.0", "Plain Terms", "允许商业使用和再许可，授权包含贡献相关专利。分发时让接收者能取得完整条款。", patents, "You may sublicense under these terms. Ensure everyone receiving a copy can read this license. If you learn that a notice was omitted, restore it and notify affected recipients promptly.");
add("AFL-3.0", "Academic", "分发衍生作品时保留署名并标记修改。授权方须提供可编辑源码，允许下游另订相容条款。", patents, defense, retain, changed, source, "The original licensor must supply source or keep it freely accessible while distributing the Work. Obtain recipients' express agreement when distributing copies.", simple);
add("ECL-2.0", "Institutional", "适合高校协作项目。专利授权按贡献者和机构的授权范围限定，发布修改版时保留通知并标记改动。", changed, retain, "For institutional submissions the patent grant below covers only claims arising from the named contributors' work that the institution has authority to license. Preserve relevant NOTICE credits.", patents, defense);
add("PSF-2.0", "Change Summary", "分发修改版时保留版权声明，附一份简明的改动摘要，避免暗示原作者为新版本背书。", retain, endorse, "Include a short summary of changes with every distributed derivative, including binary distributions.");
add("Artistic-2.0", "Package", "发布修改版软件包时记录改动，并通过改名、公开修改源码或向维护者提供改动等方式区分版本。", retain, patents, "Keep standard packages intact. Document all modifications. To distribute a modified package, either offer changes to the original maintainer under this license, use a distinct package name and document the differences, or make its complete modified source freely available under these terms. You may charge for support and distribution.");
add("MS-PL", "Public Source", "分发源码时沿用本许可，二进制可以另订相容条款。保留原有声明，并包含贡献者专利授权。", retain, patents, defense, "Distribute any source portions only under this license. You may distribute compiled forms under other consistent terms without an obligation to publish source.");

group = "源码共享";
const install = "For a consumer device sold with covered binaries, supply the information and keys needed to install and run a modified version if you or another party retain that ability.";
const relink = "Applications using the library may retain their own terms. Give prominent library credit, permit modification and reverse engineering for debugging such modifications, and enable replacement by a compatible modified library through dynamic linking or by supplying relinkable application objects and instructions.";
const commercial = "If you distribute commercially, defend and indemnify other contributors against third-party claims caused by your commercial commitments or conduct, excluding infringement claims based solely on their contributions.";
add("GPL-3.0-only", "Program 3", "分发程序及其修改版时，整个受许可的程序须使用相同条款并提供对应源码。涉及可更换软件的消费设备时还要给出安装信息。", share, changed, source, provide, install, patents, "You may not invoke anti-circumvention law to stop recipients exercising these permissions.");
add("GPL-2.0-only", "Program 2", "分发二进制须随附完整源码，或作出至少三年有效的书面供源承诺。修改后的程序整体沿用本许可。", share, changed, source, "For each binary distribution, supply corresponding source or a written offer valid for at least three years to give any eligible third party that source at no more than the cost of physical delivery. Equivalent download access suffices for downloads. If conflicting obligations prevent compliance, do not distribute.");
add("AGPL-3.0-only", "Network", "除了分发时的源码义务，部署修改版提供网络服务时，还须让远程用户免费取得该版本的对应源码。", share, changed, source, provide, install, patents, network);
add("LGPL-3.0-only", "Library 3", "适合供应用链接的库。分发时开放库及其修改的源码，允许用户替换或重新链接库，必要时提供设备安装信息。", source, "Treat the library, including modifications to it, as the covered Work. Distribute its source under this license.", provide, relink, install, patents);
add("LGPL-2.1-only", "Library 2.1", "库的修改版须保持库的形式并提供源码。应用可使用自己的条款，但分发组合时要允许替换库和调试改动。", source, "Distribute modified library versions as libraries under this license. Mark edits and their dates. Supply library source with distributed binaries or offer it in writing for at least three years for no more than delivery cost.", relink);
add("MPL-2.0", "File", "以文件为单位共享源码。包含原代码的文件及其改动沿用本许可，较大项目中的独立文件可以采用其他条款。", fileShare, source, provide, patents, defense, retain);
add("EPL-2.0", "Module 2", "分发时应提供模块及其修改的源码，独立模块和单纯调用接口的文件可以单独授权。商业分发方须承担相应责任。", fileShare, "Declarations and calls used solely to connect independent modules do not by themselves bring those modules within the covered files.", source, provide, patents, defense, commercial);
add("EPL-1.0", "Module 1", "新增的独立模块可以另行许可。分发目标码时须说明如何取得原程序及其贡献的源码，商业分发另有赔偿义务。", "Distribute the program and contributions to it in source form under these terms. Independent additions distributed as separate modules may have different terms. With object code identify contributors, disclaim warranties on their behalf and explain how to obtain covered source.", source, provide, patents, defense, commercial);
add("CDDL-1.0", "File Notice", "保留文件级声明，标明修改者，分发可执行文件时告知接收者如何取得受本许可约束的源码。", fileShare, source, provide, retain, patents, "Identify yourself as contributor in each changed file. Keep all notices in its source. Any extra warranty or support is at your own expense and risk.");
add("MS-RL", "Reciprocal File", "含原代码的文件必须随分发提供源码。未包含这些代码的文件可以自行选择许可。", fileShare, "Include the full source of every covered file with each distribution, including distributions of compiled forms.", retain, patents, defense);
add("OSL-3.0", "External Use", "向组织外部提供应用服务也触发源码共享。对外部署或分发时应提供对应源码，并取得接受条款的明确表示。", share, changed, source, provide, patents, defense, "Treat use by anyone outside your organization over a network as distribution. Make source available free of charge to those users. Obtain express assent from recipients when distributing.");
add("EUPL-1.2", "Communication 1.2", "向公众提供程序功能也触发源码义务。分发或在线提供时，须保留声明和修改记录并交付源码。此版不继承原许可的兼容清单。", share, source, provide, changed, retain, patents, "Treat public communication, including online access to essential functions, as distribution. Make the corresponding source freely available throughout that access. No alternative compatible license is designated.");
add("EUPL-1.1", "Communication 1.1", "分发或向其他人在线提供程序时，须保留版权及修改记录，并在提供期间持续开放对应源码。", share, source, provide, changed, retain, "Providing other people access to the essential functions over a network counts as distribution. Provide source for as long as access lasts. Contributors license patents necessary to use their contributions in the Work.");
add("CECILL-2.1", "Integrated Module", "分发修改版时一并开放整合进程序的内部模块源码。通过接口独立运行的外部模块可以单独许可。", share, source, provide, patents, "Include modules integrated into the program in the covered Work. External independent modules communicating through documented interfaces may have separate terms. Document modifications and dates.");
add("Vim", "Maintainer", "发布修改版时标明差异和负责人。可以向维护者提供修改，或公开提供修改版的完整源码。", retain, changed, "Distinguish modified versions by name and identify a contact for changes. Either supply the maintainer with changes and rights to redistribute them under these terms, or give recipients free access to full modified source under this license.");

group = "免署名与公有领域参考";
const minimal = "You need not give separate author credit. Include the section 2 restrictions and this license as required there.";
const reserved = "This is a conditional grant. The rightsholders retain copyright and make no public domain dedication.";
add("0BSD", "Zero Credit", "允许有偿或无偿使用，免除额外署名。为使排除条款持续有效，分发时仍须附上许可。", minimal, "These permissions extend to source and binary forms with or without a fee.");
add("MIT-0", "No Credit", "可合并、出售和再许可，无须在产品中单独致谢。转授权时须保留排除条款。", minimal, "You may merge and sublicense copies on consistent terms, including as part of a commercial product.");
add("Unlicense", "Broad Software", "允许在任意平台以源码或二进制使用和出售软件。为保留排除权，作者保有版权，不作公有领域奉献。", minimal, reserved, "These permissions cover software in source and executable form on any platform.");
add("WTFPL", "Any Purpose", "在排除条款范围内允许任意用途，无须额外署名。若修改许可文本，须另取许可名称。", minimal, "You may use the Work for any purpose permitted here. If you adapt this license text for your own original material, use a different license name.");
add("CC0-1.0", "Broad Work", "适合希望尽量放宽作品和数据使用条件的作者。授权覆盖数据库权，保留版权和排除条款，不作权利放弃。", minimal, reserved, noPatent, "For all media and purposes, contributors license corresponding database rights and agree not to assert moral rights against permitted uses to the extent lawful.");
add("PDDL-1.0", "Broad Data", "广泛许可数据库的提取、再利用与组合。保留排除权，数据项本身的第三方权利须另行核对。", minimal, reserved, "Database makers authorize extraction, combination and reuse of all or any part of the database under their database rights. Rights in individual third-party contents are separate.");

group = "内容与数据";
const credit = "When sharing, credit designated authors, retain supplied notices, link to the original where practicable and indicate changes and earlier modifications. Remove attribution on reasonable request where feasible.";
const alike = "Share adaptations only under this license. Do not impose additional restrictions or technical barriers on recipients.";
const data = "The grant includes any database rights the licensor holds, including extraction and reuse of substantial parts. Rights in separate third-party items remain outside this grant.";
for (const [suffix, name, summary] of [
  ["BY", "Attribution", "署名并注明改动后可以商用和分享改编版本。"],
  ["BY-SA", "Attribution Share", "允许商用。分享改编作品时须署名、注明改动并沿用本许可。"],
  ["BY-ND", "Attribution Intact", "可商用并署名传播原作。允许私下改编，公开传播限未改编版本。"],
  ["BY-NC", "Attribution Noncommercial", "允许以非商业目的复制、改编和传播，须保留署名并标明改动。"],
  ["BY-NC-SA", "Noncommercial Share", "只限非商业用途。公开改编版须署名、标明改动并沿用本许可。"],
  ["BY-NC-ND", "Noncommercial Intact", "限于非商业用途。可以私下改编，分享时须署名并保持作品原样。"]
]) {
  add("CC-" + suffix + "-4.0", name, summary,
    "You may publicly perform, display and communicate the Work in any medium. The following limits qualify every permission above.", credit, data, noPatent,
    ...[suffix.includes("NC") && nc, suffix.includes("ND") && nd, suffix.includes("SA") && alike].filter(Boolean));
}
add("ODbL-1.0", "Database Share", "公开使用衍生数据库须以相同条款提供数据库或重建所需的改动。用数据库制作图表等成果时应注明来源。", data, credit, "When publicly using a derived database or a work produced from it, offer the full derived database or all changes needed to reconstruct it in machine-readable form under this license at no charge online. Credit the database on public outputs. Independent outputs need not be licensed as databases.");
add("ODC-By-1.0", "Database Credit", "提取、复用和改编数据库时保留署名。公开发布查询结果、图表等成果时须标明数据库来源。", data, credit, "For public use of outputs, display a reasonably prominent credit identifying the database and its license. You may license new database contributions separately subject to section 2.");
add("GFDL-1.3-only", "Manual", "适合手册和教材。修改版须保留修订历史及指定的不变章节。大量分发不可编辑副本时还要提供可编辑版本。", credit, alike, "Give modified editions a distinct title. Preserve history, designated invariant sections and required cover texts. Add a dated revision entry. With over 100 non-editable copies supply an editable version or a free download maintained for at least a year after last distribution.");
add("LPPL-1.3c", "Typesetting", "适合排版宏包。修改版须清楚标明变更、维护者和原始版本的获取方式，避免被误认成原版。", retain, "Identify changed components as modified at run time wherever the original identifies itself. Record changes, maintenance status and the current maintainer. Include the original or adequate directions for obtaining it. Do not imply that the original maintainer supports a fork.");
add("OFL-1.1", "Font", "字体可嵌入文档或随软件销售，不能单独出售。修改版须避开保留字体名。使用字体排印的文档可单独许可。", "You may embed or bundle the font, but may not sell it by itself. Distribute the font and modified fonts only under these terms. Do not use reserved font names for modified versions without written permission. Documents made with the font are outside this license except for embedded font software.", endorse);

group = "硬件设计";
const hardware = "You may make, test, use and distribute physical products from the design. Preserve design notices, including source locations. Provide the license and notices with products or in accompanying documentation.";
const design = "Provide the preferred editable design files, modification history and instructions for making the product, or a free download available for at least three years after last distribution, under this license.";
add("CERN-OHL-P-2.0", "Hardware Permissive", "允许制造和销售硬件，保留设计声明和源码位置。修改后的设计文件无须公开。", hardware, patents, changed, simple);
add("CERN-OHL-W-2.0", "Hardware File", "分发设计或实物时提供受许可设计及其改动的可编辑文件。独立连接的设计可以另行许可。", hardware, patents, changed, design, "This obligation covers the licensed design and changes to it. Independent designs interfacing with it may keep their own terms.");
add("CERN-OHL-S-2.0", "Hardware Complete", "分发硬件时提供制造完整产品所需的设计文件。可直接购买的通用部件可用型号和来源代替内部设计。", hardware, patents, changed, design, "Include all designs needed to make the distributed product. For standard available components give sufficient sourcing and interface information instead of internal designs.");

group = "商业与服务限制";
add("Elastic-2.0", "Managed Service", "允许自行运行和修改。禁止以托管服务向第三方提供主要功能，也不得绕过许可密钥或移除相关声明。", retain, changed, patents, defense, "You may not provide the Work as a hosted or managed service giving third parties access to a substantial set of its features. Do not bypass or disable license-key functionality, remove its notices or obscure protected features.");
add("SSPL-1.0", "Service Source", "将程序功能作为服务提供给第三方时，须开放运行该服务所需的管理、部署、监控等相关软件源码。", share, source, provide, patents, install, "If you offer the Work's functionality as a service to third parties, provide the public free network access under this license to all source needed to reproduce the service, including management, hosting, APIs, automation, backup, storage and monitoring software. Do not offer the service if you lack those rights.");
add("BUSL-1.1", "Delayed Production", "本版固定采用四年等待期。每个版本发布后四年内只允许非生产用途，期满开放生产使用，排除条款持续有效。", retain, "For each version, use in production is outside this grant until four years after its first public release. During that period only development, testing, evaluation and other non-production use are licensed. After that date the production restriction expires automatically. All other terms continue.");
add("PolyForm-Noncommercial-1.0.0", "Noncommercial Software", "适合个人学习、研究和非商业机构使用。营利用途须另获授权，分发时保留指定的声明。", nc, retain, patents, defense, "Personal study, experimentation and research without anticipated commercial application are allowed. Charities, educational institutions and public research organizations may use the Work for their noncommercial missions. Pass on any supplied required notices.");

export const groups = [...new Set(licenses.map(item => item.group))];
