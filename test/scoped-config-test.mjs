// @ts-check

import fs from "node:fs/promises";
import path from "node:path";
import vm from "node:vm";
import { describe, test } from "node:test";
import { fileURLToPath } from "node:url";
import micromatch from "micromatch";

const extensionFilePath = path.resolve(
	path.dirname(fileURLToPath(import.meta.url)),
	"../extension.mjs"
);

function getConstantLine (source, constantName) {
	const constantLineRe = new RegExp(`^const ${constantName} = .*;$`, "mu");
	const constantLineMatch = constantLineRe.exec(source);
	if (!constantLineMatch) {
		throw new Error(`Unable to find constant "${constantName}" in extension source.`);
	}
	return constantLineMatch[0];
}

function getFunctionSource (source, functionName) {
	const functionPrefix = `function ${functionName} `;
	const functionStartIndex = source.indexOf(functionPrefix);
	if (functionStartIndex < 0) {
		throw new Error(`Unable to find function "${functionName}" in extension source.`);
	}
	const functionBodyStartIndex = source.indexOf("{", functionStartIndex);
	if (functionBodyStartIndex < 0) {
		throw new Error(`Unable to find body start for "${functionName}".`);
	}
	let depth = 0;
	for (let index = functionBodyStartIndex; index < source.length; index++) {
		const character = source[index];
		if (character === "{") {
			depth++;
		}
		if (character === "}") {
			depth--;
			if (depth === 0) {
				return source.slice(functionStartIndex, index + 1);
			}
		}
	}
	throw new Error(`Unable to find body end for "${functionName}".`);
}

function loadScopedConfigHelpers (extensionSource) {
	const snippet = [
		getConstantLine(extensionSource, "sectionConfig"),
		getConstantLine(extensionSource, "sectionConfigScopes"),
		getConstantLine(extensionSource, "scopeSelectorNonFileEditors"),
		getFunctionSource(extensionSource, "isConfigObject"),
		getFunctionSource(extensionSource, "hasOwn"),
		getFunctionSource(extensionSource, "normalizeScopedConfig"),
		"globalThis.__scopedConfigHelpers = {",
		"\tnormalizeScopedConfig,",
		"\tsectionConfig,",
		"\tsectionConfigScopes,",
		"\tscopeSelectorNonFileEditors",
		"};"
	].join("\n");
	const context = vm.createContext({
		micromatch
	});
	vm.runInContext(snippet, context);
	// @ts-ignore
	return context.__scopedConfigHelpers;
}

const extensionSource = await fs.readFile(extensionFilePath, "utf8");
const {
	normalizeScopedConfig,
	sectionConfig,
	sectionConfigScopes,
	scopeSelectorNonFileEditors
} = loadScopedConfigHelpers(extensionSource);

function resolveForFilePath (config, relativePath) {
	return normalizeScopedConfig(config, {
		"isNonFileEditor": false,
		relativePath
	});
}

function resolveForNonFileEditor (config) {
	return normalizeScopedConfig(config, {
		"isNonFileEditor": true,
		"relativePath": null
	});
}

function resolveWithoutPathContext (config) {
	return normalizeScopedConfig(config, {
		"isNonFileEditor": false,
		"relativePath": null
	});
}

describe("scoped-config", () => {

	test("[CONF-01] preserves global-only configuration unchanged", (t) => {
		t.plan(2);
		const globalOnlyConfig = {
			"MD007": {
				"indent": 4
			},
			"MD013": false
		};
		const normalized = resolveWithoutPathContext(globalOnlyConfig);
		t.assert.deepEqual(normalized.config, globalOnlyConfig);
		t.assert.deepEqual(normalized.warnings, []);
	});

	test("[CONF-02] accepts mixed global and scoped configuration", (t) => {
		t.plan(4);
		const mixedConfig = {
			"MD013": false,
			"MD019": false,
			[sectionConfigScopes]: {
				"**/*.md": {
					"MD019": true
				},
				[scopeSelectorNonFileEditors]: {
					"MD041": false
				}
			}
		};
		const fileEditorResult = resolveWithoutPathContext(mixedConfig);
		const nonFileEditorResult = resolveForNonFileEditor(mixedConfig);
		t.assert.deepEqual(fileEditorResult.config, {
			"MD013": false,
			"MD019": false
		});
		t.assert.deepEqual(fileEditorResult.warnings, []);
		t.assert.deepEqual(nonFileEditorResult.config, {
			"MD013": false,
			"MD019": false,
			"MD041": false
		});
		t.assert.deepEqual(nonFileEditorResult.warnings, []);
	});

	test("[CONF-05] applies file-scoped overrides when relativePath is provided", (t) => {
		t.plan(2);
		const configWithFileScope = {
			"MD013": false,
			"MD019": false,
			[sectionConfigScopes]: {
				"docs/**/*.md": {
					"MD019": true
				}
			}
		};
		const fileEditorResult = resolveForFilePath(configWithFileScope, "docs/readme.md");
		t.assert.deepEqual(fileEditorResult.config, {
			"MD013": false,
			"MD019": true
		});
		t.assert.deepEqual(fileEditorResult.warnings, []);
	});

	test("[CONF-03] keeps scope selector interpretation literal", (t) => {
		t.plan(3);
		const selectorEdgeCaseConfig = {
			"MD013": false,
			[sectionConfigScopes]: {
				"<non-file-editors >": {
					"MD019": false
				},
				"[unterminated-glob": {
					"MD041": false
				},
				[scopeSelectorNonFileEditors]: {
					"MD047": false
				}
			}
		};
		const nonFileEditorResult = resolveForNonFileEditor(selectorEdgeCaseConfig);
		t.assert.deepEqual(nonFileEditorResult.warnings, []);
		t.assert.equal(nonFileEditorResult.config["MD047"], false);
		t.assert.equal(nonFileEditorResult.config["MD019"], undefined);
	});

	test("[CONF-04] warns for malformed scoped entries without crashing", (t) => {
		t.plan(3);
		const malformedScopedConfig = {
			"MD013": false,
			[sectionConfigScopes]: {
				"broken-entry": true,
				"nested-scopes": {
					[sectionConfigScopes]: {
						"**/*.md": {
							"MD019": false
						}
					}
				},
				[scopeSelectorNonFileEditors]: {
					"MD041": false
				}
			}
		};
		const nonFileEditorResult = resolveForNonFileEditor(malformedScopedConfig);
		t.assert.deepEqual(nonFileEditorResult.config, {
			"MD013": false,
			"MD041": false
		});
		t.assert.equal(nonFileEditorResult.warnings.length, 2);
		t.assert.deepEqual(nonFileEditorResult.warnings, [
			// eslint-disable-next-line max-len
			`Ignoring malformed "${sectionConfig}.${sectionConfigScopes}.broken-entry": value must be an object containing only markdownlint rule settings.`,
			`Ignoring malformed "${sectionConfig}.${sectionConfigScopes}.nested-scopes": nested "${sectionConfigScopes}" is not supported.`
		]);
	});

	test("[RESO-01] applies all matching file scopes in declaration order", (t) => {
		t.plan(4);
		const config = {
			"MD013": false,
			"MD024": false,
			"MD033": true,
			[sectionConfigScopes]: {
				"**/*.md": {
					"MD013": {
						"line_length": 120
					}
				},
				"docs/**/*.md": {
					"MD024": {
						"siblings_only": true
					}
				},
				"docs/reference/*.md": {
					"MD033": false
				}
			}
		};
		const result = resolveForFilePath(config, "docs/reference/guide.md");
		t.assert.deepEqual(result.warnings, []);
		t.assert.deepEqual(result.config.MD013, {
			"line_length": 120
		});
		t.assert.deepEqual(result.config.MD024, {
			"siblings_only": true
		});
		t.assert.equal(result.config.MD033, false);
	});

	test("[RESO-02] scoped matches override global keys for file paths", (t) => {
		t.plan(3);
		const config = {
			"MD013": false,
			"MD041": true,
			[sectionConfigScopes]: {
				"docs/**/*.md": {
					"MD041": false
				},
				"blog/**/*.md": {
					"MD013": true
				}
			}
		};
		const result = resolveForFilePath(config, "docs/guide.md");
		t.assert.deepEqual(result.warnings, []);
		t.assert.equal(result.config.MD041, false);
		t.assert.equal(result.config.MD013, false);
	});

	test("[RESO-03] last matching scoped key wins across overlapping selectors", (t) => {
		t.plan(3);
		const config = {
			"MD007": {
				"indent": 2
			},
			"MD029": {
				"style": "ordered"
			},
			[sectionConfigScopes]: {
				"docs/**/*.md": {
					"MD007": {
						"indent": 3
					},
					"MD029": {
						"style": "one"
					}
				},
				"docs/guides/**/*.md": {
					"MD007": {
						"indent": 4
					},
					"MD029": {
						"style": "ordered"
					}
				},
				"docs/guides/advanced/*.md": {
					"MD029": {
						"style": "zero"
					}
				}
			}
		};
		const result = resolveForFilePath(config, "docs/guides/advanced/deep-dive.md");
		t.assert.deepEqual(result.warnings, []);
		t.assert.deepEqual(result.config.MD007, {
			"indent": 4
		});
		t.assert.deepEqual(result.config.MD029, {
			"style": "zero"
		});
	});

	test("[RESO-04] preserves global rules not redefined by matching scopes", (t) => {
		t.plan(4);
		const config = {
			"MD013": false,
			"MD041": true,
			"MD029": {
				"style": "ordered"
			},
			[sectionConfigScopes]: {
				"docs/**/*.md": {
					"MD041": false
				}
			}
		};
		const result = resolveForFilePath(config, "docs/style-guide.md");
		t.assert.deepEqual(result.warnings, []);
		t.assert.equal(result.config.MD041, false);
		t.assert.equal(result.config.MD013, false);
		t.assert.deepEqual(result.config.MD029, {
			"style": "ordered"
		});
	});

	test("[RESO-04][no-match] keeps global rules when no file selectors match", (t) => {
		t.plan(2);
		const config = {
			"MD013": false,
			"MD024": false,
			[sectionConfigScopes]: {
				"docs/**/*.md": {
					"MD024": {
						"siblings_only": true
					}
				}
			}
		};
		const result = resolveForFilePath(config, "blog/updates.md");
		t.assert.deepEqual(result.warnings, []);
		t.assert.deepEqual(result.config, {
			"MD013": false,
			"MD024": false
		});
	});

	test("[RESO-04][non-file] ignores file selectors and applies non-file selector only", (t) => {
		t.plan(4);
		const config = {
			"MD013": false,
			"MD041": true,
			[sectionConfigScopes]: {
				"docs/**/*.md": {
					"MD041": false
				},
				[scopeSelectorNonFileEditors]: {
					"MD047": false
				}
			}
		};
		const result = resolveForNonFileEditor(config);
		t.assert.deepEqual(result.warnings, []);
		t.assert.equal(result.config.MD013, false);
		t.assert.equal(result.config.MD041, true);
		t.assert.equal(result.config.MD047, false);
	});

});
