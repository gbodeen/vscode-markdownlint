// @ts-check

"use strict";

// This must be CommonJS or the VS Code host fails with:
// Error: Cannot find package 'vscode' imported from .../tests.mjs

/* eslint-disable func-style */

const assert = require("node:assert");
const fs = require("node:fs/promises");
const path = require("node:path");
const vscode = require("vscode");

// eslint-disable-next-line no-empty-function
function noop () {}

function testWrapper (test) {
	return new Promise((resolve, reject) => {
		const disposables = [];
		// eslint-disable-next-line no-use-before-define
		const timeout = setTimeout(() => rejectWrapper(new Error("TEST TIMEOUT")), 10_000);
		const cleanup = () => {
			clearTimeout(timeout);
			for (const disposable of disposables) {
				disposable.dispose();
			}
			return vscode.commands.executeCommand("workbench.action.revertAndCloseActiveEditor")
				.then(() => {
					const workspaceSettingsJson = path.join(__dirname, "..", ".vscode", "settings.json");
					return fs.access(workspaceSettingsJson).then(() => fs.rm(workspaceSettingsJson), noop);
				});
		};
		const resolveWrapper = (value) => {
			cleanup().then(() => resolve(value), reject);
		};
		const rejectWrapper = (reason) => {
			cleanup().then(() => reject(reason?.stack || reason), reject);
		};
		Promise.resolve().then(() => test(resolveWrapper, rejectWrapper, disposables)).catch(rejectWrapper);
	});
}

function callbackWrapper (reject, callback) {
	Promise.resolve().then(callback).catch(reject);
}

function pause (durationMs) {
	return new Promise((resolvePause) => {
		setTimeout(resolvePause, durationMs);
	});
}

function runCommandAndWaitForTerminal (commandName, expectedTerminalName, disposables) {
	return new Promise((resolve, reject) => {
		const pollIntervalMs = 50;
		const pollTimeoutMs = 3000;
		let pollInterval = null;
		let pollTimeout = null;
		let settled = false;
		const clearWaitState = () => {
			if (pollInterval) {
				clearInterval(pollInterval);
				pollInterval = null;
			}
			if (pollTimeout) {
				clearTimeout(pollTimeout);
				pollTimeout = null;
			}
		};
		const settle = (callback) => {
			if (settled) {
				return;
			}
			settled = true;
			clearWaitState();
			callback();
		};
		const maybeResolveForTerminal = () => {
			const terminal = vscode.window.terminals.find(
				(openTerminal) => openTerminal.name === expectedTerminalName
			);
			if (terminal) {
				settle(resolve);
			}
		};
		disposables.push(
			{
				"dispose": clearWaitState
			},
			vscode.window.onDidOpenTerminal((terminal) => {
				callbackWrapper(reject, () => {
					if (terminal.name === expectedTerminalName) {
						settle(resolve);
					}
				});
			})
		);
		pollInterval = setInterval(
			() => callbackWrapper(reject, maybeResolveForTerminal),
			pollIntervalMs
		);
		pollTimeout = setTimeout(
			() => settle(() => reject(new Error(`Timed out waiting for terminal "${expectedTerminalName}"`))),
			pollTimeoutMs
		);
		vscode.commands.executeCommand(commandName).then(
			maybeResolveForTerminal,
			(error) => settle(() => reject(error))
		);
	});
}

function getDiagnostics (diagnosticChangeEvent, pathEndsWith) {
	const uris = diagnosticChangeEvent.uris.filter(
		(uri) => (uri.scheme === "file") && (uri.path.endsWith(pathEndsWith))
	);
	if (uris.length === 1) {
		const [ uri ] = uris;
		return vscode.languages.getDiagnostics(uri);
	}
	return [];
}

function getDiagnosticCodeValue (diagnostic) {
	if (!diagnostic.code) {
		return "";
	}
	// @ts-ignore
	return diagnostic.code.value || diagnostic.code;
}

// Open README.md, create 2 violations, verify diagnostics, run fixAll command
function openLintEditVerifyFixAll () {
	return testWrapper((resolve, reject, disposables) => {
		let fixedAll = false;
		disposables.push(
			vscode.window.onDidChangeActiveTextEditor((textEditor) => {
				callbackWrapper(reject, () => {
					assert.ok(textEditor.document.uri.path.endsWith("/README.md"));
					return textEditor.edit((editBuilder) => {
						// MD019
						editBuilder.insert(new vscode.Position(0, 1), " ");
						// MD012
						editBuilder.insert(new vscode.Position(1, 0), "\n");
					});
				});
			}),
			vscode.languages.onDidChangeDiagnostics((diagnosticChangeEvent) => {
				callbackWrapper(reject, () => {
					const diagnostics = getDiagnostics(diagnosticChangeEvent, "/README.md");
					if ((diagnostics.length > 0) && !fixedAll) {
						const [ md019, md012 ] = diagnostics;
						// @ts-ignore
						assert.equal(md019.code.value, "MD019");
						assert.equal(
							// @ts-ignore
							md019.code.target.toString().replace(/v\d+\.\d+\.\d+/, "v0.0.0"),
							"https://github.com/DavidAnson/markdownlint/blob/v0.0.0/doc/md019.md"
						);
						assert.equal(
							md019.message,
							"MD019/no-multiple-space-atx: Multiple spaces after hash on atx style heading"
						);
						assert.ok(md019.range.isEqual(new vscode.Range(0, 2, 0, 3)));
						assert.equal(md019.severity, vscode.DiagnosticSeverity.Warning);
						assert.equal(md019.source, "markdownlint");
						// @ts-ignore
						assert.equal(md012.code.value, "MD012");
						assert.equal(
							// @ts-ignore
							md012.code.target.toString().replace(/v\d+\.\d+\.\d+/, "v0.0.0"),
							"https://github.com/DavidAnson/markdownlint/blob/v0.0.0/doc/md012.md"
						);
						assert.equal(
							md012.message,
							"MD012/no-multiple-blanks: Multiple consecutive blank lines [Expected: 1; Actual: 2]"
						);
						assert.ok(md012.range.isEqual(new vscode.Range(2, 0, 2, 0)));
						assert.equal(md012.severity, vscode.DiagnosticSeverity.Warning);
						assert.equal(md012.source, "markdownlint");
						vscode.commands.executeCommand("markdownlint.fixAll");
						fixedAll = true;
					} else if ((diagnostics.length === 0) && fixedAll) {
						resolve();
					}
				});
			})
		);
		vscode.window.showTextDocument(vscode.Uri.file(path.join(__dirname, "..", "README.md")))
			.then(noop, reject);
	});
}

// Open README.md, create two violations, close file, verify no diagnostics
function openLintEditCloseClean () {
	return testWrapper((resolve, reject, disposables) => {
		let closedActiveEditor = false;
		disposables.push(
			vscode.window.onDidChangeActiveTextEditor((textEditor) => {
				// eslint-disable-next-line consistent-return
				callbackWrapper(reject, () => {
					if (textEditor) {
						assert.ok(textEditor.document.uri.path.endsWith("/README.md"));
						return textEditor.edit((editBuilder) => {
							editBuilder.insert(new vscode.Position(0, 1), " ");
							editBuilder.insert(new vscode.Position(1, 0), "\n");
						});
					}
				});
			}),
			vscode.languages.onDidChangeDiagnostics((diagnosticChangeEvent) => {
				callbackWrapper(reject, () => {
					const diagnostics = getDiagnostics(diagnosticChangeEvent, "/README.md");
					if ((diagnostics.length > 0) && !closedActiveEditor) {
						vscode.commands.executeCommand("workbench.action.closeActiveEditor");
						closedActiveEditor = true;
					} else if ((diagnostics.length === 0) && closedActiveEditor) {
						resolve();
					}
				});
			})
		);
		vscode.window.showTextDocument(vscode.Uri.file(path.join(__dirname, "..", "README.md")))
			.then(noop, reject);
	});
}

// Open README.md, add non-default violation (autolink), verify diagnostic
function addNonDefaultViolation () {
	return testWrapper((resolve, reject, disposables) => {
		let validated = false;
		disposables.push(
			vscode.window.onDidChangeActiveTextEditor((textEditor) => {
				// eslint-disable-next-line consistent-return
				callbackWrapper(reject, () => {
					if (textEditor) {
						assert.ok(textEditor.document.uri.path.endsWith("/README.md"));
						return textEditor.edit((editBuilder) => {
							editBuilder.insert(new vscode.Position(2, 0), "<https:\\example.com>\n\n");
						});
					}
				});
			}),
			vscode.languages.onDidChangeDiagnostics((diagnosticChangeEvent) => {
				callbackWrapper(reject, () => {
					const diagnostics = getDiagnostics(diagnosticChangeEvent, "/README.md");
					if ((diagnostics.length === 1) && !validated) {
						// @ts-ignore
						assert.equal(diagnostics[0].code.value, "MD054");
						validated = true;
						vscode.commands.executeCommand("workbench.action.revertAndCloseActiveEditor")
							.then(noop, reject);
					} else if ((diagnostics.length === 0) && validated) {
						// Make sure diagonstics are clean for next test
						resolve();
					}
				});
			})
		);
		vscode.window.showTextDocument(vscode.Uri.file(path.join(__dirname, "..", "README.md")))
			.then(noop, reject);
	});
}

// Open README.md, create violations, save file, open diff view, undo edits
function openEditDiffRevert () {
	return testWrapper((resolve, reject, disposables) => {
		let runOnce = false;
		let intervalId = null;
		disposables.push(
			vscode.window.onDidChangeActiveTextEditor((textEditor) => {
				// eslint-disable-next-line consistent-return
				callbackWrapper(reject, () => {
					if (!runOnce) {
						runOnce = true;
						assert.ok(textEditor.document.uri.path.endsWith("/CHANGELOG.md"));
						return textEditor.edit((editBuilder) => {
							editBuilder.insert(new vscode.Position(0, 1), " ");
							editBuilder.insert(new vscode.Position(1, 0), "\n");
						}).then(
							() => textEditor.document.save()
						);
					}
				});
			}),
			vscode.workspace.onDidSaveTextDocument(() => {
				callbackWrapper(reject, () => {
					intervalId = setInterval(() => vscode.commands.executeCommand("git.openChange"), 50);
				});
			}),
			vscode.window.onDidChangeVisibleTextEditors((textEditors) => {
				callbackWrapper(reject, () => {
					if (textEditors.length === 2) {
						clearInterval(intervalId);
						vscode.commands.executeCommand("undo").then(
							() => vscode.commands.executeCommand("workbench.action.files.save")
						).then(
							() => vscode.commands.executeCommand("workbench.action.closeAllEditors")
						).then(resolve);
					}
				});
			})
		);
		vscode.window.showTextDocument(vscode.Uri.file(path.join(__dirname, "..", "CHANGELOG.md")))
			.then(noop, reject);
	});
}

// Open README.md, add custom rule, verify diagnostics, remove
function dynamicWorkspaceSettingsChange () {
	return testWrapper((resolve, reject, disposables) => {
		const configuration = vscode.workspace.getConfiguration("markdownlint");
		let editedSettings = false;
		let validated = false;
		disposables.push(
			vscode.languages.onDidChangeDiagnostics((diagnosticChangeEvent) => {
				callbackWrapper(reject, () => {
					const diagnostics = getDiagnostics(diagnosticChangeEvent, "/README.md");
					if ((diagnostics.length === 0) && !editedSettings) {
						editedSettings = true;
						configuration.update("customRules", [ "./test-ui/first-line.cjs" ], vscode.ConfigurationTarget.Workspace);
					} else if ((diagnostics.length > 0) && editedSettings) {
						validated = true;
						configuration.update("customRules", undefined, vscode.ConfigurationTarget.Workspace);
					} else if ((diagnostics.length === 0) && validated) {
						resolve();
					}
				});
			})
		);
		vscode.window.showTextDocument(vscode.Uri.file(path.join(__dirname, "..", "README.md")))
			.then(noop, reject);
	});
}

// Open README.md, verify mixed scoped config remains compatible and malformed scope is non-fatal
function scopedConfigCompatibility () {
	return testWrapper((resolve, reject, disposables) => {
		const configuration = vscode.workspace.getConfiguration("markdownlint");
		const mixedScopedConfig = {
			"MD019": false,
			"scopes": {
				"**/*.md": {
					"MD019": true
				},
				"<non-file-editors>": {
					"MD019": false
				}
			}
		};
		const malformedScopedConfig = {
			"MD019": true,
			"scopes": {
				"**/*.md": {
					"MD019": false
				},
				"<non-file-editors>": {
					"MD019": false
				},
				"broken-scope": true
			}
		};
		let editedDocument = false;
		let requestedMalformedConfig = false;
		let malformedConfigApplied = false;
		let resetConfig = false;
		disposables.push(
			vscode.window.onDidChangeActiveTextEditor((textEditor) => {
				// eslint-disable-next-line consistent-return
				callbackWrapper(reject, () => {
					if (textEditor && !editedDocument) {
						assert.ok(textEditor.document.uri.path.endsWith("/README.md"));
						return textEditor.edit((editBuilder) => {
							// MD019
							editBuilder.insert(new vscode.Position(0, 1), " ");
						}).then(() => {
							editedDocument = true;
						});
					}
				});
			}),
			vscode.languages.onDidChangeDiagnostics((diagnosticChangeEvent) => {
				callbackWrapper(reject, () => {
					if (!editedDocument) {
						return;
					}
					const diagnostics = getDiagnostics(diagnosticChangeEvent, "/README.md");
					const hasMd019 = diagnostics.some((diagnostic) => getDiagnosticCodeValue(diagnostic) === "MD019");
					if (!requestedMalformedConfig) {
						if (!hasMd019) {
							requestedMalformedConfig = true;
							configuration.update("config", malformedScopedConfig, vscode.ConfigurationTarget.Workspace).then(
								() => {
									malformedConfigApplied = true;
								},
								reject
							);
						}
						return;
					}
					if (malformedConfigApplied && hasMd019 && !resetConfig) {
						resetConfig = true;
						configuration.update("config", undefined, vscode.ConfigurationTarget.Workspace)
							.then(resolve, reject);
					}
				});
			})
		);
		configuration.update("config", mixedScopedConfig, vscode.ConfigurationTarget.Workspace).then(
			() => vscode.window.showTextDocument(vscode.Uri.file(path.join(__dirname, "..", "README.md"))),
			reject
		).then(noop, reject);
	});
}

// Open README.md, verify overlapping scopes use last-match and remain parity-safe with workspace lint
function scopedConfigPathPrecedence () {
	return testWrapper((resolve, reject, disposables) => {
		const configuration = vscode.workspace.getConfiguration("markdownlint");
		const readmeUri = vscode.Uri.file(path.join(__dirname, "..", "README.md"));
		const initialTerminals = new Set(vscode.window.terminals);
		const scopedPrecedenceConfig = {
			"MD019": false,
			"scopes": {
				"**": {
					"MD019": false
				},
				"**/*": {
					"MD019": true
				}
			}
		};
		const pollIntervalMs = 50;
		const pollTimeoutMs = 3000;
		let pollInterval = null;
		const stopPolling = () => {
			if (pollInterval) {
				clearInterval(pollInterval);
				pollInterval = null;
			}
		};
		const waitForDiagnostics = (predicate, description) => new Promise((resolveWait, rejectWait) => {
			stopPolling();
			const startTime = Date.now();
			pollInterval = setInterval(() => {
				const diagnostics = vscode.languages.getDiagnostics(readmeUri);
				if (predicate(diagnostics)) {
					stopPolling();
					resolveWait();
					return;
				}
				if ((Date.now() - startTime) >= pollTimeoutMs) {
					stopPolling();
					rejectWait(new Error(`Timed out waiting for ${description}`));
				}
			}, pollIntervalMs);
		});
		const diagnosticCodesMatch = (diagnostics, expectedCodes) => {
			const diagnosticCodes = new Set(
				diagnostics.map((diagnostic) => getDiagnosticCodeValue(diagnostic))
			);
			if (diagnosticCodes.size !== expectedCodes.size) {
				return false;
			}
			for (const code of expectedCodes) {
				if (!diagnosticCodes.has(code)) {
					return false;
				}
			}
			return true;
		};
		const precedenceCodes = new Set([ "MD019", "first-line" ]);
		const disposeParityTerminals = () => {
			for (const terminal of vscode.window.terminals) {
				if (!initialTerminals.has(terminal)) {
					terminal.dispose();
				}
			}
		};
		disposables.push({
			"dispose": stopPolling
		});
		configuration.update("config", scopedPrecedenceConfig, vscode.ConfigurationTarget.Workspace).then(
			() => vscode.window.showTextDocument(readmeUri),
			reject
		).then(
			(textEditor) => textEditor.edit((editBuilder) => {
				// MD019 (should remain enabled by the last matching scope)
				editBuilder.insert(new vscode.Position(0, 1), " ");
			})
				.then(() => configuration.update(
					"customRules",
					[ "./test-ui/first-line.cjs" ],
					vscode.ConfigurationTarget.Workspace
				))
				.then(() => waitForDiagnostics(
					(diagnostics) => diagnosticCodesMatch(diagnostics, precedenceCodes),
					"active-document precedence diagnostics (MD019 + first-line)"
				))
				.then(() => vscode.commands.executeCommand("markdownlint.lintWorkspace"))
				.then(() => waitForDiagnostics(
					(diagnostics) => diagnosticCodesMatch(diagnostics, precedenceCodes),
					"workspace lint parity diagnostics for the same README target"
				))
				.then(() => {
					disposeParityTerminals();
				})
				.then(() => Promise.all([
					configuration.update("config", undefined, vscode.ConfigurationTarget.Workspace),
					configuration.update("customRules", undefined, vscode.ConfigurationTarget.Workspace)
				]))
				.then(resolve),
			reject
		).then(noop, reject);
	});
}

// Open README.md, apply a burst of config updates, verify latest config controls diagnostics
function scopedConfigRefreshBurstLatestWins () {
	return testWrapper((resolve, reject, disposables) => {
		const configuration = vscode.workspace.getConfiguration("markdownlint");
		const readmeUri = vscode.Uri.file(path.join(__dirname, "..", "README.md"));
		const burstConfigOne = {
			"MD019": false,
			"scopes": {
				"**/*": {
					"MD019": true
				}
			}
		};
		const burstConfigTwo = {
			"MD019": true,
			"scopes": {
				"**/*": {
					"MD019": true
				}
			}
		};
		const burstConfigThree = {
			"MD019": false,
			"scopes": {
				"**/*": {
					"MD019": false
				},
				"**": {
					"MD019": false
				}
			}
		};
		const pollIntervalMs = 50;
		const pollTimeoutMs = 3500;
		let pollInterval = null;
		const stopPolling = () => {
			if (pollInterval) {
				clearInterval(pollInterval);
				pollInterval = null;
			}
		};
		const waitForDiagnostics = (predicate, description) => new Promise((resolveWait, rejectWait) => {
			stopPolling();
			const startTime = Date.now();
			pollInterval = setInterval(() => {
				const diagnostics = vscode.languages.getDiagnostics(readmeUri);
				if (predicate(diagnostics)) {
					stopPolling();
					resolveWait();
					return;
				}
				if ((Date.now() - startTime) >= pollTimeoutMs) {
					stopPolling();
					rejectWait(new Error(`Timed out waiting for ${description}`));
				}
			}, pollIntervalMs);
		});
		disposables.push({
			"dispose": stopPolling
		});
		vscode.window.showTextDocument(readmeUri).then(
			(textEditor) => textEditor.edit((editBuilder) => {
				// MD019
				editBuilder.insert(new vscode.Position(0, 1), " ");
			}),
			reject
		).then(
			() => waitForDiagnostics(
				(diagnostics) => diagnostics.some((diagnostic) => getDiagnosticCodeValue(diagnostic) === "MD019"),
				"initial MD019 diagnostics"
			),
			reject
		).then(
			() => configuration.update("config", burstConfigOne, vscode.ConfigurationTarget.Workspace),
			reject
		).then(
			() => configuration.update("config", burstConfigTwo, vscode.ConfigurationTarget.Workspace),
			reject
		).then(
			() => configuration.update("config", burstConfigThree, vscode.ConfigurationTarget.Workspace),
			reject
		).then(
			() => waitForDiagnostics(
				(diagnostics) => !diagnostics.some((diagnostic) => getDiagnosticCodeValue(diagnostic) === "MD019"),
				"burst latest-state diagnostics without MD019"
			),
			reject
		).then(
			() => configuration.update("config", undefined, vscode.ConfigurationTarget.Workspace),
			reject
		).then(
			resolve,
			reject
		).then(noop, reject);
	});
}

// Open README.md, perform rapid on-type edits under scoped config, verify diagnostics settle stably
function scopedConfigOnTypeStability () {
	return testWrapper((resolve, reject, disposables) => {
		const configuration = vscode.workspace.getConfiguration("markdownlint");
		const readmeUri = vscode.Uri.file(path.join(__dirname, "..", "README.md"));
		const scopedTypingConfig = {
			"MD019": false,
			"scopes": {
				"**/*.md": {
					"MD019": true
				}
			}
		};
		const settleWindowMs = 700;
		let settled = false;
		let burstComplete = false;
		let settleTimeout = null;
		let postBurstDiagnosticChanges = 0;
		const clearSettleTimeout = () => {
			if (settleTimeout) {
				clearTimeout(settleTimeout);
				settleTimeout = null;
			}
		};
		const resetConfigAndResolve = () => {
			if (settled) {
				return;
			}
			settled = true;
			clearSettleTimeout();
			configuration.update("config", undefined, vscode.ConfigurationTarget.Workspace)
				.then(resolve, reject);
		};
		const verifySettledDiagnostics = () => {
			if (!burstComplete || settled) {
				return;
			}
			const diagnostics = vscode.languages.getDiagnostics(readmeUri);
			const hasMd019 = diagnostics.some((diagnostic) => getDiagnosticCodeValue(diagnostic) === "MD019");
			assert.ok(hasMd019);
			assert.ok(postBurstDiagnosticChanges <= 4);
			resetConfigAndResolve();
		};
		const scheduleSettleVerification = () => {
			if (!burstComplete || settled) {
				return;
			}
			clearSettleTimeout();
			settleTimeout = setTimeout(
				() => callbackWrapper(reject, verifySettledDiagnostics),
				settleWindowMs
			);
		};
		disposables.push(
			{
				"dispose": clearSettleTimeout
			},
			vscode.languages.onDidChangeDiagnostics((diagnosticChangeEvent) => {
				callbackWrapper(reject, () => {
					if (!burstComplete || settled) {
						return;
					}
					const hasReadmeUri = diagnosticChangeEvent.uris.some((uri) => uri.path.endsWith("/README.md"));
					if (hasReadmeUri) {
						postBurstDiagnosticChanges++;
						scheduleSettleVerification();
					}
				});
			})
		);
		configuration.update("config", scopedTypingConfig, vscode.ConfigurationTarget.Workspace).then(
			() => vscode.window.showTextDocument(readmeUri),
			reject
		).then(
			(textEditor) => textEditor.edit((editBuilder) => {
				// MD019 - add an extra space after "#"
				editBuilder.insert(new vscode.Position(0, 1), " ");
			}).then(
				() => pause(75)
			).then(
				() => textEditor.edit((editBuilder) => {
					// Remove the extra space and then re-add it quickly to simulate rapid typing churn
					editBuilder.delete(new vscode.Range(0, 1, 0, 2));
				})
			).then(
				() => pause(75)
			).then(
				() => textEditor.edit((editBuilder) => {
					editBuilder.insert(new vscode.Position(0, 1), " ");
				})
			),
			reject
		).then(
			() => {
				burstComplete = true;
				scheduleSettleVerification();
			},
			reject
		).then(noop, reject);
	});
}

// Run lintWorkspace command
function lintWorkspace () {
	return testWrapper((resolve, reject, disposables) => {
		runCommandAndWaitForTerminal(
			"markdownlint.lintWorkspace",
			"Lint all Markdown files in the workspace with markdownlint",
			disposables
		).then(resolve, reject);
	});
}

const tests = [
	openLintEditVerifyFixAll,
	openLintEditCloseClean,
	addNonDefaultViolation
];
if (vscode.workspace.workspaceFolders) {
	tests.push(
		openEditDiffRevert,
		dynamicWorkspaceSettingsChange,
		scopedConfigCompatibility,
		scopedConfigPathPrecedence,
		scopedConfigRefreshBurstLatestWins,
		scopedConfigOnTypeStability,
		// Run this last because its diagnostics persist after test completion
		lintWorkspace
	);
}

module.exports = { tests };
