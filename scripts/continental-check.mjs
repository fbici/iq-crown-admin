#!/usr/bin/env node
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { baselineFromExport, loadAdditions, loadExistingFromExport } from './continental-additions.mjs';
import { TARGET_PER_CATEGORY } from './continental-content.mjs';

const AUDIT_PATH = new URL('../continental-audit-banque.json', import.meta.url);

export function check({ baseline, existing = null, additions }) {
  const base = new Map((baseline?.categories ?? []).map(row => [`${row.countryId}|${row.category}`, row.distinctValid]));
  const rows = [];
  for (const country of additions.countries) {
    for (const [key, added] of Object.entries(additions.perCategory)) {
      const [countryId, category] = key.split('|');
      if (countryId !== country.countryId) continue;
      const before = base.get(key) ?? 0;
      rows.push({ countryId, countryStatus: country.status, isNew: country.isNew, category, before, added, after: before + added, complete: before + added >= TARGET_PER_CATEGORY });
    }
  }
  rows.sort((a, b) => a.countryId.localeCompare(b.countryId) || a.category.localeCompare(b.category));
  const remaining = rows.filter(row => !row.complete).reduce((n, row) => n + (TARGET_PER_CATEGORY - row.after), 0);
  const deferred = additions.countries.filter(country => country.isNew && country.ready !== true)
    .map(country => ({ countryId: country.countryId, status: country.status, questionCount: country.questionCount, missingQuestions: country.missingQuestions ?? 8 * TARGET_PER_CATEGORY }))
    .sort((a, b) => a.countryId.localeCompare(b.countryId));
  return {
    rows,
    deferred,
    totals: {
      files: additions.totals.files,
      questions: additions.totals.questions,
      newCountries: additions.totals.newCountries,
      deferredCountries: deferred.length,
      deferredQuestions: deferred.reduce((n, entry) => n + entry.missingQuestions, 0),
      categoriesTouched: rows.length,
      categoriesComplete: rows.filter(row => row.complete).length,
      remainingInTouchedCategories: remaining,
      exportChecked: Boolean(existing),
      baselineSource: baseline?.source ?? 'none',
    },
    existing,
  };
}

export function formatReport(result) {
  const lines = [];
  const { totals, rows, deferred } = result;
  lines.push(`Ajouts : ${totals.questions} questions dans ${totals.files} fiches (${totals.newCountries} nouveaux pays), ${totals.categoriesTouched} catégories touchées, ${totals.categoriesComplete} à ${TARGET_PER_CATEGORY}.`);
  lines.push(`Baseline : ${totals.baselineSource}${totals.exportChecked ? ' + contrôles id/texte sur l export' : ''} — déficit restant dans les catégories touchées : ${totals.remainingInTouchedCategories}.`);
  if (totals.deferredCountries) {
    lines.push(`Différés (pays nouveaux non complets, jamais publiés en l état) : ${totals.deferredCountries} pays, ${totals.deferredQuestions} questions manquantes.`);
  }
  lines.push('');
  lines.push('pays'.padEnd(24) + 'statut'.padEnd(8) + 'catégorie'.padEnd(42) + 'avant'.padStart(6) + 'ajout'.padStart(6) + 'après'.padStart(6) + '  état');
  for (const row of rows) {
    lines.push(row.countryId.padEnd(24) + (row.isNew ? 'nouveau' : 'existant').padEnd(10) + row.category.padEnd(42)
      + String(row.before).padStart(6) + String(row.added).padStart(6) + String(row.after).padStart(6) + (row.complete ? '  complet' : '  incomplet'));
  }
  for (const entry of deferred) {
    lines.push(entry.countryId.padEnd(24) + 'différé'.padEnd(10) + `${entry.status} · ${entry.questionCount}/${8 * TARGET_PER_CATEGORY} questions`.padEnd(42)
      + ''.padStart(6) + ''.padStart(6) + ''.padStart(6) + `  manque ${entry.missingQuestions}`);
  }
  return lines.join('\n');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [, , exportPath] = process.argv;
  if (process.argv.length > 3) throw new Error('Usage : node scripts/continental-check.mjs [export-firestore.json]');
  let baseline = null;
  let existing = null;
  if (exportPath) {
    if (!existsSync(exportPath)) throw new Error(`Export introuvable : ${exportPath}`);
    baseline = baselineFromExport(exportPath);
    existing = loadExistingFromExport(exportPath);
  } else if (existsSync(AUDIT_PATH)) {
    baseline = JSON.parse(readFileSync(AUDIT_PATH, 'utf8').replace(/^﻿/, ''));
  } else {
    throw new Error('Fournissez l export Firestore ou créez continental-audit-banque.json avec bank-audit.');
  }
  const additions = loadAdditions({ baseline, existing });
  const result = check({ baseline, existing, additions });
  const out = process.env.CHECK_OUT;
  if (out) writeFileSync(out, JSON.stringify(result, null, 2) + '\n', { flag: 'wx' });
  console.log(formatReport(result));
}
