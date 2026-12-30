import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

test("finance.html contient un JavaScript valide", () => {
  const html = readFileSync(new URL("../finance.html", import.meta.url), "utf8");
  const scripts = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)]
    .filter(([, attributes]) => !/\bsrc\s*=/.test(attributes))
    .map(([, , source]) => source)
    .filter(source => source.trim());
  assert.ok(scripts.length > 0);
  scripts.forEach((source, index) => assert.doesNotThrow(() => new vm.Script(source), "Script finance n°" + (index + 1)));
});

test("les accès lecture, saisie, validation et budgets sont indépendants", () => {
  const html = readFileSync(new URL("../finance.html", import.meta.url), "utf8");
  assert.match(html, /scopes\.includes\("finance\.read"\)/);
  assert.match(html, /scopes\.includes\("finance\.manage"\)/);
  assert.match(html, /scopes\.includes\("finance\.validate"\)/);
  assert.match(html, /scopes\.includes\("finance\.budgets\.manage"\)/);
  assert.match(html, /if\(canValidate\)/);
  assert.match(html, /t\.createdBy!==user\.uid/);
  assert.match(html, /canManage/);
  assert.match(html, /if\(canBudgetManage\)/);
});

test("les indicateurs comptabilisent uniquement les opérations validées", () => {
  const html = readFileSync(new URL("../finance.html", import.meta.url), "utf8");
  assert.match(html, /transactions\.filter\(t=>t\.status==="validee"\)/);
  assert.match(html, /status:"soumise"/);
  assert.match(html, /Exporter le registre filtré/);
  assert.match(html, /function renderExpenseChart\(\)/);
});

test("les données financières restent séparées et les opérations ne sont pas supprimées", () => {
  const rules = readFileSync(new URL("../firestore.rules", import.meta.url), "utf8");
  assert.match(rules, /match \/financeTransactions\//);
  assert.match(rules, /match \/financeBudgets\//);
  assert.match(rules, /staffHasScope\("finance\.validate"\)/);
  assert.match(rules, /allow delete: if false;/);
});


test("le registre Finance expose les fiches détaillées et les rapports de trésorerie", () => {
  const html = readFileSync(new URL("../finance.html", import.meta.url), "utf8");
  assert.match(html, /id="transactionDialog"/);
  assert.match(html, /function showTransactionDetails\(t\)/);
  assert.match(html, /function renderMonthlyChart\(\)/);
  assert.match(html, /function renderPaymentSummary\(\)/);
  assert.match(html, /id="paymentRows"/);
  assert.match(html, /id="monthlyChart"/);
});


test("les apports en nature sont exclus du solde de trésorerie et des flux mensuels", () => {
  const html = readFileSync(new URL("../finance.html", import.meta.url), "utf8");
  assert.match(html, /cashIncome/);
  assert.match(html, /paymentMethod!=="nature"/);
  assert.match(html, /Solde de trésorerie/);
  assert.match(html, /Contribution en nature/);
});

test("les fiches imprimables restent des documents internes et ne se présentent pas comme des reçus fiscaux", () => {
  const html = readFileSync(new URL("../finance.html", import.meta.url), "utf8");
  assert.match(html, /id="printTransaction"/);
  assert.match(html, /function printTransaction\(\)/);
  assert.match(html, /window\.print\(\)/);
  assert.match(html, /ni un reçu fiscal ni une attestation de don officielle/);
  assert.match(html, /id="printSheet"/);
});

test("l'export du registre conserve la traçabilité de création, validation et rejet", () => {
  const html = readFileSync(new URL("../finance.html", import.meta.url), "utf8");
  assert.match(html, /"Créée par \(UID\)","Validée par \(UID\)","Validée le","Motif du rejet"/);
  assert.match(html, /t\.createdBy,t\.validatedBy,dateLabel\(t\.validatedAt\),t\.rejectionReason/);
  assert.match(html, /\["Créée par \(UID\)",t\.createdBy\|\|"—"\]/);
  assert.match(html, /\["Validée par \(UID\)",t\.validatedBy\|\|"—"\]/);
});

test("les budgets disposent d'un export CSV distinct avec montants rapprochés selon les droits", () => {
  const html = readFileSync(new URL("../finance.html", import.meta.url), "utf8");
  assert.match(html, /id="exportBudgets"/);
  assert.match(html, /function exportBudgetsCsv\(\)/);
  assert.match(html, /spent===null\?"Non autorisé":spent/);
  assert.match(html, /WAT-budgets-previsionnels\.csv/);
  assert.match(html, /String\.fromCharCode\(0xFEFF\)/);
});

test("le registre des caisses est isolé et les opérations peuvent référencer un compte actif", () => {
  const html = readFileSync(new URL("../finance.html", import.meta.url), "utf8");
  const rules = readFileSync(new URL("../firestore.rules", import.meta.url), "utf8");
  assert.match(html, /id="accountsArea"/);
  assert.match(html, /id="accountForm"/);
  assert.match(html, /id="accountId"/);
  assert.match(html, /function renderAccounts\(\)/);
  assert.match(html, /function closeAccount\(a\)/);
  assert.match(html, /finance\.accounts\.manage/);
  assert.match(rules, /match \/financeAccounts\//);
  assert.match(rules, /request\.resource\.data\.accountId/);
  assert.match(rules, /get\(\/databases\/\$\(database\)\/documents\/financeAccounts/);
  assert.match(rules, /allow delete: if false;/);
});

test("les transferts internes sont distincts des recettes et dépenses et soumis à validation", () => {
  const html = readFileSync(new URL("../finance.html", import.meta.url), "utf8");
  const rules = readFileSync(new URL("../firestore.rules", import.meta.url), "utf8");
  assert.match(html, /id="transferForm"/);
  assert.match(html, /id="transferRows"/);
  assert.match(html, /function renderTransfers\(\)/);
  assert.match(html, /function reviewTransfer\(t,status\)/);
  assert.match(html, /financeTransfers/);
  assert.match(rules, /match \/financeTransfers\//);
  assert.match(rules, /request\.resource\.data\.sourceAccountId != request\.resource\.data\.destinationAccountId/);
  assert.match(rules, /request\.auth\.uid != resource\.data\.createdBy/);
});

test("les rapports financiers distinguent les apports en nature, les donateurs et les projets", () => {
  const html = readFileSync(new URL("../finance.html", import.meta.url), "utf8");
  assert.match(html, /function donorSummaryRows\(\)/);
  assert.match(html, /function renderDonorSummary\(\)/);
  assert.match(html, /function projectFinanceRows\(\)/);
  assert.match(html, /function renderProjectFinance\(\)/);
  assert.match(html, /function exportAnnualSummaryCsv\(\)/);
  assert.match(html, /function exportDonorsCsv\(\)/);
  assert.match(html, /function exportProjectFinanceCsv\(\)/);
  assert.match(html, /paymentMethod==="nature"/);
  assert.match(html, /WAT-rapport-annuel-financier\.csv/);
  assert.match(html, /WAT-synthese-contributions\.csv/);
  assert.match(html, /WAT-situation-financiere-projets\.csv/);
});

test("le calcul budgétaire exclut les autres années, statuts, projets et catégories", () => {
  const html = readFileSync(new URL("../finance.html", import.meta.url), "utf8");
  const source = html.match(/function matchesBudget\(b,t\)\{[\s\S]*?function budgetExpenseTotal\(b\)\{[\s\S]*?\}/)?.[0];
  assert.ok(source, "budgetExpenseTotal doit être défini");
  const calculate = vm.runInNewContext(source + "; budgetExpenseTotal", {
    canRead: true,
    transactions: [
      { type: "depense", status: "validee", projectId: "p1", date: "2027-02-01", category: "education", amount: 100 },
      { type: "depense", status: "validee", projectId: "p1", date: "2027-03-01", category: "logistique", amount: 50 },
      { type: "depense", status: "validee", date: "2027-03-02", category: "transport", amount: 25 },
      { type: "depense", status: "validee", projectId: "p2", date: "2027-04-01", category: "social", amount: 40 },
      { type: "depense", status: "validee", date: "2027-04-02", category: "education", amount: 15 },
      { type: "depense", status: "validee", projectId: "p1", date: "2026-02-01", category: "education", amount: 20 },
      { type: "depense", status: "soumise", projectId: "p1", date: "2027-02-03", category: "education", amount: 30 },
      { type: "recette", status: "validee", projectId: "p1", date: "2027-02-04", category: "education", amount: 1000 }
    ]
  });
  assert.equal(calculate({ year: 2027, category: "education", projectId: "p1" }), 100);
  assert.equal(calculate({ year: 2027, category: "fonctionnement", projectId: "p1" }), 50);
  assert.equal(calculate({ year: 2027, category: "projet", projectId: "p1" }), 150);
  assert.equal(calculate({ year: 2027, category: "projet" }), 190);
  assert.equal(calculate({ year: 2027, category: "education" }), 15);
  assert.equal(calculate({ year: 2027, category: "fonctionnement" }), 25);
});

test("le suivi budgétaire rapproche les dépenses par exercice, projet et affectation", () => {
  const html = readFileSync(new URL("../finance.html", import.meta.url), "utf8");
  assert.match(html, /function budgetExpenseTotal\(b\)/);
  assert.match(html, /b\.category==="projet"\|\|\(b\.category==="fonctionnement"\?operating\.includes\(t\.category\):t\.category===b\.category\)/);
  assert.match(html, /const spent=budgetExpenseTotal\(b\)/);
  assert.match(html, /const spent=budgetExpenseTotal\(b\);return \[b\.year/);
  assert.match(html, /même exercice, projet et affectation/);
});

test("les exports de transferts et rapprochements conservent la piste d'audit", () => {
  const html = readFileSync(new URL("../finance.html", import.meta.url), "utf8");
  assert.match(html, /function exportReconciliationsCsv\(\)[\s\S]*Créé par \(UID\)[\s\S]*Validé par \(UID\)[\s\S]*Motif du rejet/);
  assert.match(html, /function exportTransfersCsv\(\)[\s\S]*Créé par \(UID\)[\s\S]*Validé par \(UID\)[\s\S]*Motif du rejet/);
  assert.match(html, /dateLabel\(r\.validatedAt\)/);
  assert.match(html, /dateLabel\(t\.validatedAt\)/);
});

test("la synthèse des donateurs regroupe les variantes de casse, accents et espaces", () => {
  const html = readFileSync(new URL("../finance.html", import.meta.url), "utf8");
  assert.match(html, /name\.normalize\("NFD"\)/);
  assert.match(html, /toLocaleLowerCase\("fr"\)/);
  assert.ok(html.includes(String.raw`replace(/[\\u0300-\\u036f]/g,"")`) === false);
  assert.ok(html.includes(String.raw`replace(/[\u0300-\u036f]/g,"")`));
  assert.ok(html.includes(String.raw`replace(/\s+/g," ")`));
  assert.match(html, /const row=groups\.get\(key\)\|\|\{name,count:0,cash:0,inKind:0,total:0\}/);
});

test("les explications des comptes et rapprochements décrivent correctement le solde d'ouverture", () => {
  const html = readFileSync(new URL("../finance.html", import.meta.url), "utf8");
  assert.match(html, /Le solde d’ouverture est une déclaration initiale enregistrée à la création du compte/);
  assert.match(html, /Le calcul reprend le solde d’ouverture du compte s’il est applicable à la date du relevé/);
  assert.match(html, /function accountComputedBalance\(accountId,asOfDate\)/);
  assert.match(html, /account&&\(!asOfDate\|\|\(account\.openingDate\|\|""\)<=asOfDate\)/);
});

test("le registre et son export acceptent une plage de dates inclusive", () => {
  const html = readFileSync(new URL("../finance.html", import.meta.url), "utf8");
  assert.match(html, /\.filter-date\{display:flex;align-items:center;gap:6px/);
  assert.match(html, /id="dateFrom" type="date"/);
  assert.match(html, /id="dateTo" type="date"/);
  assert.match(html, /\(!from\|\|\(t\.date\|\|""\)>=from\)&&\(!to\|\|\(t\.date\|\|""\)<=to\)/);
  assert.match(html, /"accountFilter","dateFrom","dateTo"/);
  assert.match(html, /filteredTransactions\(\)\.map\(t=>\[t\.date/);
});

test("le registre peut être filtré par compte et les exports suivent ce filtre", () => {
  const html = readFileSync(new URL("../finance.html", import.meta.url), "utf8");
  assert.match(html, /id="accountFilter"/);
  assert.match(html, /function fillTransactionAccountFilter\(\)/);
  assert.match(html, /account==="__none__"\?!t\.accountId:t\.accountId===account/);
  assert.match(html, /fillAccountSelect\(\);fillTransactionAccountFilter\(\);fillTransferSelects\(\)/);
  assert.match(html, /"yearFilter","accountFilter"/);
  assert.match(html, /filteredTransactions\(\)\.map\(t=>\[t\.date/);
});

test("tous les rapports financiers de répartition suivent le même filtre d'exercice", () => {
  const html = readFileSync(new URL("../finance.html", import.meta.url), "utf8");
  assert.match(html, /function renderExpenseChart\(\).*?selected=\$\("yearFilter"\)\.value/s);
  assert.match(html, /function renderPaymentSummary\(\).*?selected=\$\("yearFilter"\)\.value/s);
  assert.match(html, /if\(id==="yearFilter"\)\{renderExpenseChart\(\);renderMonthlyChart\(\);renderPaymentSummary\(\);renderDonorSummary\(\);renderProjectFinance\(\)\}/);
});

test("les rapports par donateur et par projet suivent le filtre d'exercice", () => {
  const html = readFileSync(new URL("../finance.html", import.meta.url), "utf8");
  assert.match(html, /const groups=new Map\(\),selected=\$\("yearFilter"\)\.value/);
  assert.match(html, /renderDonorSummary\(\);renderProjectFinance\(\)/);
  assert.match(html, /\["don","cotisation","subvention","collecte"\]/);
});

test("le registre des transferts internes est exportable séparément", () => {
  const html = readFileSync(new URL("../finance.html", import.meta.url), "utf8");
  assert.match(html, /id="exportTransfers"/);
  assert.match(html, /function exportTransfersCsv\(\)/);
  assert.match(html, /WAT-transferts-internes\.csv/);
});

test("la clôture annuelle est visible, irréversible et intégrée aux formulaires", () => {
  const html = readFileSync(new URL("../finance.html", import.meta.url), "utf8");
  const rules = readFileSync(new URL("../firestore.rules", import.meta.url), "utf8");
  assert.match(html, /id="periodArea"/);
  assert.match(html, /id="periodForm"/);
  assert.match(html, /function closePeriod\(year,note\)/);
  assert.match(html, /fiscalYear:date\.slice\(0,4\)/);
  assert.match(rules, /match \/financePeriods\//);
  assert.match(rules, /finance\.periods\.manage/);
  assert.match(rules, /!exists\(\/databases\/\$\(database\)\/documents\/financePeriods/);
  assert.match(rules, /request\.resource\.data\.date\.matches/);
});

test("le rapprochement des comptes conserve un instantané distinct du solde et exige un second valideur", () => {
  const html = readFileSync(new URL("../finance.html", import.meta.url), "utf8");
  const rules = readFileSync(new URL("../firestore.rules", import.meta.url), "utf8");
  assert.match(html, /id="reconciliationArea"/);
  assert.match(html, /id="reconciliationForm"/);
  assert.match(html, /function accountComputedBalance\(accountId,asOfDate\)/);
  assert.match(html, /function renderReconciliations\(\)/);
  assert.match(html, /financeReconciliations/);
  assert.match(rules, /match \/financeReconciliations\//);
  assert.match(rules, /request\.auth\.uid != resource\.data\.createdBy/);
  assert.match(rules, /allow delete: if false;/);
});

test("la clôture d’un compte exige aussi un droit de lecture du registre financier", () => {
  const rules = readFileSync(new URL("../firestore.rules", import.meta.url), "utf8");
  const html = readFileSync(new URL("../finance.html", import.meta.url), "utf8");
  assert.match(rules, /match \/financeAccounts\/[\s\S]*?allow update, delete: if false/);
  assert.match(html, /if\(canAccountsManage&&canRead\)/);
});

test("les clôtures annuelles disposent d’un export CSV de leurs instantanés", () => {
  const html = readFileSync(new URL("../finance.html", import.meta.url), "utf8");
  assert.match(html, /id="exportClosedPeriods"/);
  assert.match(html, /function exportClosedPeriodsCsv\(\)/);
  assert.match(html, /WAT-clotures-annuelles\.csv/);
  assert.match(html, /exportClosedPeriodsCsv\);/);
});

test("la clôture annuelle fige une synthèse comptable consultable", () => {
  const html = readFileSync(new URL("../finance.html", import.meta.url), "utf8");
  const rules = readFileSync(new URL("../firestore.rules", import.meta.url), "utf8");
  assert.match(html, /function buildPeriodSnapshot\(year\)/);
  assert.doesNotMatch(html, /collection\("financePeriods"\)\.doc\(year\)\.set/);
  assert.match(html, /p\.snapshot\|\|\{\}/);
  assert.match(rules, /match \/financePeriods\/[\s\S]*?allow create, update, delete: if false/);
});

test("la clôture d’un compte est bloquée côté interface tant que des écritures, transferts ou rapprochements sont en attente", () => {
  const html = readFileSync(new URL("../finance.html", import.meta.url), "utf8");
  assert.match(html, /pendingTransactions=transactions\.filter\(t=>t\.accountId===a\.id&&t\.status==="soumise"\)/);
  assert.match(html, /pendingTransfers=transfers\.filter\(t=>\(t\.sourceAccountId===a\.id\|\|t\.destinationAccountId===a\.id\)&&t\.status==="soumise"\)/);
  assert.match(html, /pendingReconciliations=reconciliations\.filter\(r=>r\.accountId===a\.id&&r\.status==="soumise"\)/);
  assert.match(html, /Clôture impossible/);
});

test("les rapprochements utilisent un instantané daté et disposent d'un export CSV", () => {
  const html = readFileSync(new URL("../finance.html", import.meta.url), "utf8");
  assert.match(html, /accountComputedBalance\(accountId,date\)/);
  assert.match(html, /function exportReconciliationsCsv\(\)/);
  assert.match(html, /id="exportReconciliations"/);
  assert.match(html, /WAT-rapprochements-financiers\.csv/);
  assert.match(html, /Le calcul reprend le solde d’ouverture du compte s’il est applicable à la date du relevé/i);
  assert.match(html, /Les opérations sans compte associé sont exclues/i);
});

test("les soldes d'ouverture sont déclarés une fois, immuables et intégrés aux rapprochements", () => {
  const html = readFileSync(new URL("../finance.html", import.meta.url), "utf8");
  const rules = readFileSync(new URL("../firestore.rules", import.meta.url), "utf8");
  assert.match(html, /id="accountOpeningBalance"/);
  assert.match(html, /id="accountOpeningDate"/);
  assert.match(html, /openingBalances=accounts\.reduce/);
  assert.match(html, /balance:opening\+income-expense\+incoming-outgoing/);
  assert.match(rules, /request\.resource\.data\.openingBalance is int/);
  assert.match(rules, /request\.resource\.data\.date >= get\(/);
  assert.match(rules, /match \/financeAccounts\/[\s\S]*?allow update, delete: if false/);
});


test("les soldes de trésorerie et des comptes excluent les mouvements datés dans le futur", () => {
  const html = readFileSync(new URL("../finance.html", import.meta.url), "utf8");
  assert.match(html, /asOf=todayLocal\(\),cashValid=valid\.filter\(t=>\(t\.date\|\|""\)<=asOf\)/);
  assert.match(html, /accountBalanceDetails\(a\.id,todayLocal\(\)\)/);
  const helpers = html.match(/function accountBalanceDetails[^\n]+\nfunction accountComputedBalance[^\n]+/)?.[0];
  assert.ok(helpers);
  const balance = vm.runInNewContext(helpers + "; accountComputedBalance", {
    accounts: [{ id: "a", openingDate: "2025-01-01", openingBalance: 100 }],
    transactions: [
      { accountId: "a", date: "2025-01-04", status: "validee", type: "recette", amount: 50 },
      { accountId: "a", date: "2025-01-04", status: "validee", type: "recette", paymentMethod: "nature", amount: 900 },
      { accountId: "a", date: "2025-01-04", status: "validee", type: "depense", amount: 30 },
      { accountId: "a", date: "2025-02-01", status: "validee", type: "depense", amount: 90 },
      { accountId: "a", date: "2025-01-04", status: "soumise", type: "depense", amount: 80 },
    ],
    transfers: [
      { destinationAccountId: "a", date: "2025-01-04", status: "validee", amount: 25 },
      { sourceAccountId: "a", date: "2025-02-01", status: "validee", amount: 55 },
    ],
  });
  assert.equal(balance("a", "2024-12-31"), 0);
  assert.equal(balance("a", "2025-01-04"), 145);
  assert.equal(balance("a", "2025-02-01"), 0);
});


test("la date proposée après une nouvelle opération utilise le calendrier local", () => {
  const html = readFileSync(new URL("../finance.html", import.meta.url), "utf8");
  assert.match(html, /\$\("operationDate"\)\.value=todayLocal\(\)/);
  assert.doesNotMatch(html, /toISOString\(\)\.slice\(0,10\)/);
  assert.match(html, /function todayLocal\(\)/);
});


test("les transferts et rapprochements respectent la date d'ouverture de chaque compte", () => {
  const html = readFileSync(new URL("../finance.html", import.meta.url), "utf8");
  const source = html.match(/function accountEligibleForDate\(account,date\)\{[\s\S]*?\}\r?\n(?=function accountComputedBalance)/)?.[0];
  assert.ok(source, "accountEligibleForDate doit être défini");
  const eligible = vm.runInNewContext(source + "; accountEligibleForDate", {});
  const account = { status: "actif", openingDate: "2026-04-15" };
  assert.equal(eligible(account, "2026-04-14"), false);
  assert.equal(eligible(account, "2026-04-15"), true);
  assert.equal(eligible(account, "2026-04-16"), true);
  assert.equal(eligible({ ...account, status: "clos" }, "2026-04-16"), false);
  assert.equal(eligible(account, ""), false);
  assert.match(html, /!accountEligibleForDate\(source,date\)\|\|!accountEligibleForDate\(destination,date\)/);
  assert.match(html, /if\(!accountEligibleForDate\(account,date\)\|\|!Number\.isSafeInteger\(statementBalance\)/);
});


test("la clôture d'un compte exige un solde nul et aucun mouvement futur", () => {
  const html = readFileSync(new URL("../finance.html", import.meta.url), "utf8");
  const close = html.match(/async function closeAccount\(a\)\{[\s\S]*?\}\r?\n(?=async function review)/)?.[0] || "";
  assert.ok(close, "closeAccount doit être défini");
  assert.match(close, /balance=accountComputedBalance\(a\.id,todayLocal\(\)\)/);
  assert.match(close, /if\(balance!==0\)/);
  assert.match(close, /futureTransactions=transactions\.filter/);
  assert.match(close, /futureTransfers=transfers\.filter/);
  assert.match(close, /futureTransactions\|\|futureTransfers/);
  assert.match(close, /Transférez ou régularisez intégralement ce solde/);
});


test("la clôture annuelle ne peut viser que des exercices terminés", () => {
  const html = readFileSync(new URL("../finance.html", import.meta.url), "utf8");
  assert.match(html, /year>=todayLocal\(\)\.slice\(0,4\)/);
  assert.match(html, /un exercice ne peut être clôturé qu’après la fin de l’année concernée/);
  assert.match(html, /y<currentYear&&!periods\.some/);
});

test("l'instantané annuel ne compte que les comptes ouverts avant la fin de l'exercice", () => {
  const html = readFileSync(new URL("../finance.html", import.meta.url), "utf8");
  const source = html.match(/function buildPeriodSnapshot\(year\)\{[^\n]*/)?.[0];
  assert.ok(source, "buildPeriodSnapshot doit être défini");
  const build = vm.runInNewContext(source + "; buildPeriodSnapshot", {
    transactions: [
      { date: "2025-03-01", status: "validee", type: "recette", paymentMethod: "especes", amount: 100 },
      { date: "2025-04-01", status: "validee", type: "recette", paymentMethod: "nature", amount: 50 },
      { date: "2025-05-01", status: "validee", type: "depense", amount: 30 },
      { date: "2025-06-01", status: "soumise", type: "depense", amount: 500 }
    ],
    transfers: [{ date: "2025-07-01", status: "validee" }],
    reconciliations: [{ date: "2025-08-01", status: "validee" }],
    accounts: [
      { openingDate: "2024-12-15" },
      { openingDate: "2025-12-31" },
      { openingDate: "2026-01-01" }
    ],
    budgets: [{ year: 2025 }, { year: 2026 }]
  });
  const snapshot = build("2025");
  assert.equal(snapshot.receiptsCash, 100);
  assert.equal(snapshot.receiptsInKind, 50);
  assert.equal(snapshot.expenses, 30);
  assert.equal(snapshot.netCash, 70);
  assert.equal(snapshot.validatedTransactionCount, 3);
  assert.equal(snapshot.transferCount, 1);
  assert.equal(snapshot.reconciliationCount, 1);
  assert.equal(snapshot.accountCount, 2);
  assert.equal(snapshot.budgetCount, 1);
});


test("les exports CSV neutralisent les formules même après des espaces ou caractères invisibles", () => {
  const html = readFileSync(new URL("../finance.html", import.meta.url), "utf8");
  const source = html.match(/function csvCell\(value\)\{[\s\S]*?\}/)?.[0];
  assert.ok(source, "csvCell doit être défini");
  const csvCell = vm.runInNewContext(source + "; csvCell");
  assert.equal(csvCell("=1+1"), "\"'=1+1\"");
  assert.equal(csvCell("   =1+1"), "\"'   =1+1\"");
  assert.equal(csvCell("\t@SUM(A1)"), "\"'\t@SUM(A1)\"");
  assert.equal(csvCell("Nom \"WAT\""), "\"Nom \"\"WAT\"\"\"");
  assert.equal(csvCell(-12500), '"-12500"');
  assert.equal(csvCell("-12500"), '"' + "'-12500" + '"');
  assert.equal(csvCell("=-12500"), '"' + "'=-12500" + '"');
  assert.equal(csvCell("Don WAT"), "\"Don WAT\"");
});


test("une opération sans compte est explicitement signalée comme exclue des soldes par compte", () => {
  const html = readFileSync(new URL("../finance.html", import.meta.url), "utf8");
  assert.match(html, /Sans compte associé — suivi global uniquement/);
  assert.match(html, /reste dans le registre global, mais ne sera pas intégrée au solde/);
  assert.match(html, /if\(method!==\"nature\"&&matchingAccounts\.length>0&&!accountId\)/);
});


test("les KPI recettes et dépenses validées couvrent le même périmètre temporel", () => {
  const html = readFileSync(new URL("../finance.html", import.meta.url), "utf8");
  const source = html.match(/function renderKpis\(\)\{[^\n]*/)?.[0] || "";
  assert.ok(source.includes('income=valid.filter(t=>t.type==="recette")'));
  assert.ok(source.includes('expense=valid.filter(t=>t.type==="depense")'));
  assert.ok(source.includes('cashValid=valid.filter(t=>(t.date||"")<=asOf)'));
  assert.ok(source.includes('cashExpense=cashValid.filter(t=>t.type==="depense")'));
  assert.ok(source.includes("cashBalance=cashIncome-cashExpense+openingBalances"));
});


test("la synthèse des donateurs sépare espèces et nature et ignore les opérations non éligibles", () => {
  const html = readFileSync(new URL("../finance.html", import.meta.url), "utf8");
  const source = html.split("\n").find(line => line.startsWith("function donorSummaryRows()"));
  assert.ok(source, "donorSummaryRows doit être défini sur une ligne");
  const summarize = vm.runInNewContext(source + "; donorSummaryRows", {
    $: id => ({ value: id === "yearFilter" ? "2027" : "" }),
    transactions: [
      { status: "validee", type: "recette", category: "don", date: "2027-01-02", counterparty: "École WAT", paymentMethod: "especes", amount: 100 },
      { status: "validee", type: "recette", category: "subvention", date: "2027-02-02", counterparty: "ecole   wat", paymentMethod: "nature", amount: 40 },
      { status: "soumise", type: "recette", category: "don", date: "2027-03-02", counterparty: "École WAT", paymentMethod: "especes", amount: 900 },
      { status: "validee", type: "recette", category: "vente", date: "2027-03-03", counterparty: "École WAT", paymentMethod: "especes", amount: 500 },
      { status: "validee", type: "recette", category: "don", date: "2026-12-31", counterparty: "École WAT", paymentMethod: "especes", amount: 700 }
    ]
  });
  const rows = summarize();
  assert.equal(rows.length, 1);
  assert.equal(rows[0].count, 2);
  assert.equal(rows[0].cash, 100);
  assert.equal(rows[0].inKind, 40);
  assert.equal(rows[0].total, 140);
});

test("la situation financière par projet exclut les opérations en attente et calcule le net hors nature", () => {
  const html = readFileSync(new URL("../finance.html", import.meta.url), "utf8");
  const source = html.split("\n").find(line => line.startsWith("function projectFinanceRows()"));
  assert.ok(source, "projectFinanceRows doit être défini sur une ligne");
  const summarize = vm.runInNewContext(source + "; projectFinanceRows", {
    $: id => ({ value: id === "yearFilter" ? "2027" : "" }),
    transactions: [
      { status: "validee", type: "recette", date: "2027-01-02", projectId: "p1", projectName: "Nour", paymentMethod: "especes", amount: 100 },
      { status: "validee", type: "recette", date: "2027-01-03", projectId: "p1", projectName: "Nour", paymentMethod: "nature", amount: 30 },
      { status: "validee", type: "depense", date: "2027-01-04", projectId: "p1", projectName: "Nour", amount: 40 },
      { status: "soumise", type: "depense", date: "2027-01-05", projectId: "p1", projectName: "Nour", amount: 900 },
      { status: "validee", type: "recette", date: "2027-01-06", projectId: "p2", projectName: "Autre", paymentMethod: "especes", amount: 500 },
      { status: "validee", type: "depense", date: "2026-12-31", projectId: "p1", projectName: "Nour", amount: 700 }
    ]
  });
  const rows = summarize();
  assert.equal(rows.length, 2, "les deux projets ayant des opérations validées doivent apparaître");
  const nour = rows.find(row => row.id === "p1");
  assert.ok(nour);
  assert.equal(nour.income, 130);
  assert.equal(nour.inKind, 30);
  assert.equal(nour.expense, 40);
  assert.equal(nour.income - nour.inKind - nour.expense, 60);
  assert.equal(rows.find(row => row.id === "p2").income, 500);
});


test("la liste des clôtures inclut les années de rapprochement et d'ouverture des comptes", () => {
  const html = readFileSync(new URL("../finance.html", import.meta.url), "utf8");
  const source = html.split("\n").find(line => line.startsWith("function fillPeriodSelect()"));
  assert.ok(source, "fillPeriodSelect doit être défini sur une ligne");
  const select = {
    value: "2024",
    options: [],
    replaceChildren() { this.options = []; },
    add(option) { this.options.push(option); }
  };
  const fill = vm.runInNewContext(source + "; fillPeriodSelect", {
    $: () => select,
    todayLocal: () => "2026-11-19",
    transactions: [],
    transfers: [],
    reconciliations: [{ date: "2023-08-01" }],
    accounts: [{ openingDate: "2024-05-01" }, { openingDate: "2026-01-01" }],
    budgets: [],
    periods: [],
    Option: function (label, value) { return { label, value }; }
  });
  fill();
  assert.deepEqual(select.options.map(option => option.value), ["2024", "2023"]);
  assert.equal(select.value, "2024");
});


test("la clôture directe reste suspendue même pour un exercice passé", async () => {
  const html = readFileSync(new URL("../finance.html", import.meta.url), "utf8");
  const source = html.split("\n").find(line => line.includes("async function closePeriod("));
  assert.ok(source, "closePeriod doit être défini");
  let confirmed = false;
  const errors = [];
  const close = vm.runInNewContext(source + "; closePeriod", {
    canPeriodsManage: true,
    canRead: true,
    periods: [],
    todayLocal: () => "2026-11-19",
    transactions: [],
    transfers: [],
    reconciliations: [],
    accounts: [],
    budgets: [],
    buildPeriodSnapshot: () => ({ receiptsCash: 0, receiptsInKind: 0, expenses: 0, netCash: 0 }),
    money: value => String(value),
    confirm: () => { confirmed = true; return false; },
    say: message => errors.push(message)
  });
  await close("2025", "Test");
  assert.equal(confirmed, false);
  assert.match(errors[0], /Clôture suspendue/);
});


test("la validation d'une opération est bloquée dès l'interface pour son propre auteur", () => {
  const html = readFileSync(new URL("../finance.html", import.meta.url), "utf8");
  assert.match(html, /async function review\(t,status\)\{if\(!canValidate\|\|!user\|\|t\.status!==\"soumise\"\|\|t\.createdBy===user\.uid\)return;/);
});

test("le contrôleur financier dispose d'un périmètre de consultation distinct dans l'interface", () => {
  const html = readFileSync(new URL("../finance.html", import.meta.url), "utf8");
  const rules = readFileSync(new URL("../firestore.rules", import.meta.url), "utf8");
  assert.match(html, /scopes\.includes\("finance\.control\.read"\)/);
  assert.match(rules, /staffHasScope\("finance\.control\.read"\)/);
});

test("l’interface financière charge l’identité visuelle WAT partagée", () => {
  const html = readFileSync(new URL("../finance.html", import.meta.url), "utf8");
  const brand = readFileSync(new URL("../wat-brand.css", import.meta.url), "utf8");
  assert.match(html, /<link rel="stylesheet" href="wat-brand\.css">/);
  assert.match(html, /<meta name="theme-color" content="#103047">/);
  assert.match(brand, /--wat-turquoise:#1d788f/);
  assert.match(brand, /--wat-gold:#d2b75f/);
  assert.match(brand, /--wat-deep:#103047/);
  assert.match(brand, /\.wat-crystal-surface/);
});

test("le chargement Finance conserve les identifiants des sept collections", () => {
  const html = readFileSync(new URL("../finance.html", import.meta.url), "utf8");
  const load = html.split("\n").find(line => line.includes("async function load()"));
  assert.ok(load);
  assert.equal([...load.matchAll(/\{\.\.\.d\.data\(\),id:d\.id\}/g)].length, 7);
  assert.doesNotMatch(load, /\{id:d\.id,\.\.\.d\.data\(\)\}/);
});

test("le chargeur Finance résout les liens malgré les identifiants hérités", async () => {
  const html = readFileSync(new URL("../finance.html", import.meta.url), "utf8");
  const source = html.split("\n").find(line => line.startsWith("async function load()"));
  const collections = {
    transactions: "financeTransactions", budgets: "financeBudgets", projects: "projects",
    accounts: "financeAccounts", transfers: "financeTransfers", periods: "financePeriods",
    reconciliations: "financeReconciliations"
  };
  const select = { value: "", replaceChildren() {}, add() {} };
  const context = {
    ledgerLoad: 0, auditYear: {value:""}, clearAudit() {}, prepareAudit() {},
    clearLookup() {},
    financeSession: 1,
    canRead: true, canBudgetRead: true, canProjectsRead: true, canAccountsRead: true, canPeriodsRead: true,
    WATFirebase: { db: { collection(name) {
      return { async get() {
        return { docs: [{ id: name + "-actual", data: () => ({
          id: "legacy", name, projectId: "projects-actual", accountId: "financeAccounts-actual"
        }) }] };
      } };
    } } },
    $: () => select,
    Option: function () {}
  };
  for (const field of Object.keys(collections)) context[field] = [];
  for (const name of [
    "fillProjectSelect", "fillAccountSelect", "fillTransactionAccountFilter", "fillTransferSelects",
    "fillPeriodSelect", "renderKpis", "renderTransactions", "renderExpenseChart", "renderMonthlyChart",
    "renderPaymentSummary", "renderBudgets", "renderDonorSummary", "renderProjectFinance",
    "renderAccounts", "renderTransfers", "renderPeriods", "renderReconciliations", "fillReconciliationAccounts"
  ]) context[name] = () => {};
  await vm.runInNewContext(source + "\nload()", context);
  for (const [field, collection] of Object.entries(collections)) {
    assert.equal(context[field][0].id, collection + "-actual", field);
  }
  assert.equal(context.transactions[0].projectName, "projects");
  assert.equal(context.transactions[0].accountName, "financeAccounts");
  assert.equal(context.budgets[0].projectName, "projects");
  const requested = [];
  context.canRead = false;
  context.canAccountsRead = false;
  context.canPeriodsRead = false;
  const originalCollection = context.WATFirebase.db.collection;
  context.WATFirebase.db.collection = name => {
    requested.push(name);
    return originalCollection(name);
  };
  await vm.runInNewContext(source + "\nload()", context);
  assert.deepEqual(requested, ["financeBudgets", "projects"]);
  for (const field of ["transactions", "accounts", "transfers", "periods", "reconciliations"]) {
    assert.equal(context[field].length, 0, field);
  }
  assert.equal(context.budgets[0].id, "financeBudgets-actual");
  assert.equal(context.budgets[0].projectName, "projects");
});

test("une lecture Finance tardive ne remplace pas les données de la nouvelle session", async () => {
  const html = readFileSync(new URL("../finance.html", import.meta.url), "utf8");
  const source = html.split("\n").find(line => line.startsWith("async function load()"));
  let finish;
  const context = {
    ledgerLoad: 0, auditYear: {value:""}, clearAudit() {}, prepareAudit() {},
    financeSession: 1,
    canRead: false, canBudgetRead: true, canProjectsRead: false,
    canAccountsRead: false, canPeriodsRead: false,
    budgets: [{ id: "current" }],
    WATFirebase: { db: { collection: () => ({
      get: () => new Promise(resolve => { finish = resolve; })
    }) } }
  };
  const pending = vm.runInNewContext(source + "\nload()", context);
  context.financeSession++;
  finish({ docs: [{ id: "old", data: () => ({}) }] });
  await pending;
  assert.equal(context.budgets[0].id, "current");
});

test("seule une erreur de la session Finance active est affichée", async () => {
  const html = readFileSync(new URL("../finance.html", import.meta.url), "utf8");
  const observer = html.slice(html.indexOf("function observeFinanceAccess"), html.indexOf("if(window.WATFirebase&&WATFirebase.ready)observeFinanceAccess"));
  const failures = [];
  const messages = [];
  let notify;
  const auth = { onAuthStateChanged: callback => { notify = callback; } };
  const context = {
    auth, financeSession: 0,
    init() {
      context.financeSession++;
      return new Promise((_, reject) => { failures.push(reject); });
    },
    say: message => messages.push(message),
    console: { error() {} }
  };
  vm.runInNewContext(observer + "\nobserveFinanceAccess(auth, {})", context);
  notify({ uid: "former" });
  notify({ uid: "current" });
  failures[0](Error("former"));
  await Promise.resolve();
  assert.equal(messages.length, 0);
  failures[1](Error("current"));
  await Promise.resolve();
  assert.equal(messages.length, 1);
});

test("le registre Finance retire ses droits à la révocation, au cache et au changement de compte", () => {
  const html = readFileSync(new URL("../finance.html", import.meta.url), "utf8");
  const observer = html.slice(html.indexOf("function observeFinanceAccess"), html.indexOf("if(window.WATFirebase&&WATFirebase.ready)observeFinanceAccess"));
  const calls = [];
  const listeners = new Map();
  let changeAccount;
  const auth = { onAuthStateChanged(callback) { changeAccount = callback; } };
  const db = { collection: () => ({ doc: uid => ({ onSnapshot(options, next, error) {
    assert.equal(options.includeMetadataChanges, true);
    const listener = { next, error, detached: false };
    listeners.set(uid, listener);
    return () => { listener.detached = true; };
  } }) }) };
  const context = {
    auth, db, financeSession: 0, console, say() {},
    async init(account, snapshot) {
      context.financeSession++;
      calls.push([account?.uid ?? null, snapshot?.data()?.active ?? null]);
    }
  };
  vm.runInNewContext(observer + "\nobserveFinanceAccess(auth, db)", context);
  const snapshot = (active, fromCache = false, scopes = ["finance.read"]) => ({
    exists: true, metadata: { fromCache, hasPendingWrites: false }, data: () => ({ active, scopes })
  });
  changeAccount({ uid: "A", emailVerified: true });
  const a = listeners.get("A");
  a.next(snapshot(true, true));
  a.next(snapshot(true));
  a.next(snapshot(true));
  a.next(snapshot(false));
  a.next(snapshot(true));
  a.next(snapshot(true, true));
  a.next(snapshot(true));
  changeAccount({ uid: "B", emailVerified: true });
  assert.equal(a.detached, true);
  a.next(snapshot(true));
  a.error(Error("ancien accès"));
  const b = listeners.get("B");
  b.next(snapshot(true, false, ["finance.budgets.manage"]));
  b.error(Error("accès retiré"));
  assert.deepEqual(calls, [[null,null], ["A",true], ["A",false], ["A",true],
    [null,null], ["A",true], [null,null], ["B",true], [null,null]]);
});

test("Finance utilise la déconnexion commune et signale un échec", async () => {
  const html = readFileSync(new URL("../finance.html", import.meta.url), "utf8");
  const source = html.split("\n").find(line => line.startsWith('$("logout").addEventListener'));
  let logout;
  let calls = 0;
  const messages = [];
  vm.runInNewContext(source, {
    $: () => ({ addEventListener: (_, callback) => { logout = callback; } }),
    WATFirebase: { async signOutSafely() {
      if (++calls === 2) throw Error("Déconnexion reportée");
    } },
    say: message => messages.push(message)
  });
  await logout();
  assert.deepEqual(messages, []);
  await logout();
  assert.equal(calls, 2);
  assert.deepEqual(messages, ["Déconnexion reportée"]);
});
test("la transition Finance efface le détail et la fiche avant toute lecture de droits", async () => {
  const html = readFileSync(new URL("../finance.html", import.meta.url), "utf8");
  const details = html.match(/let selectedTransaction=null;function clearPrintSheet[\s\S]*?(?=function showTransactionDetails)/)?.[0];
  const init = html.match(/^async function init\(account,snap\).*$/m)?.[0];
  assert.ok(details);
  assert.ok(init);
  const elements = {
    printSheet: { hidden: false, content: "ancienne fiche", replaceChildren() { this.content = ""; } },
    transactionDetailContent: { content: "ancien détail", replaceChildren() { this.content = ""; } },
    transactionDialog: { open: true, close() { this.open = false; } },
    auditPanel: {open:true},
    transactionForm: { cleared: false, reset() { this.cleared = true; } },
    app: {}
  };
  const context = {
    ledgerLoad: 0, auditYear: {value:""}, clearAudit() {}, prepareAudit() {},
    $: id => elements[id],
    financeSession: 1,
    clearLookup() { elements.lookupCleared = true; },
    say() {}
  };
  const run = vm.runInNewContext(details + init + "\ninit", context);
  await run({ uid: "autre-compte", emailVerified: true }, { exists: true, data() {
    assert.equal(elements.transactionDialog.open, false);
    assert.equal(elements.transactionForm.cleared, true);
    assert.equal(elements.lookupCleared, true);
    assert.equal(elements.transactionDetailContent.content, "");
    assert.equal(elements.printSheet.content, "");
    assert.equal(elements.printSheet.hidden, true);
    return { active: false };
  } });
  assert.equal(context.financeSession, 2);
});

test("l’impression générale ne reprend pas une fiche Finance après une impression explicite", () => {
  const html = readFileSync(new URL("../finance.html", import.meta.url), "utf8");
  const details = html.match(/let selectedTransaction=null;function clearPrintSheet[\s\S]*?(?=function showTransactionDetails)/)?.[0];
  const print = html.match(/let pendingPrintSelection = null;[\s\S]*?sheet\.hidden=false;\r?\n}/)?.[0];
  assert.ok(details && print);
  assert.match(html, /addEventListener\("beforeprint",prepareTransactionPrint\)/);
  const element = () => ({
    children: [],
    append(...children) { this.children.push(...children); },
    replaceChildren() { this.children = []; }
  });
  const sheet = element();
  const transactionDialog = { open: true };
  let simulatePrint;
  const run = vm.runInNewContext(details + print + `
    selectedTransaction = { session: 1, transaction: { id: "FICTIF", type: "recette" } };
    ({ printTransaction, prepareTransactionPrint })
  `, {
    $: id => ({ printSheet: sheet, transactionDialog })[id],
    canRead: true, user: { uid: "compte-fictif" }, financeSession: 1,
    window: { print: () => simulatePrint() },
    document: { createElement: element },
    statusLabels: {}, dateLabel: String, money: String, categoryLabel: String
  });
  run.prepareTransactionPrint();
  assert.equal(sheet.hidden, true);
  simulatePrint = () => {
    run.prepareTransactionPrint();
    assert.equal(sheet.hidden, false);
    assert.ok(sheet.children.some(item => item.textContent?.includes("FICTIF")));
  };
  run.printTransaction();
  // Le scénario omet volontairement afterprint, comme après une impression interrompue.
  run.prepareTransactionPrint();
  assert.equal(sheet.hidden, true);
  assert.equal(sheet.children.length, 0);
  simulatePrint = () => {
    transactionDialog.open = false;
    run.prepareTransactionPrint();
    assert.equal(sheet.hidden, true);
  };
  run.printTransaction();
});

test("la confirmation Finance conserve le reçu quand la session change pendant le rechargement", async () => {
  const html = readFileSync(new URL("../finance.html", import.meta.url), "utf8");
  const source = html.slice(html.indexOf("async function confirmFinanceCreation"), html.indexOf("function dateLabel"));
  const displayed = [];
  let resetCount = 0;
  let acknowledged = 0;
  let session = 1;
  let load = Promise.withResolvers();
  const confirm = vm.runInNewContext(source + "\nconfirmFinanceCreation", {
    load: () => load.promise, say: message => displayed.push(message)
  });
  const receipt = revision => ({
    id: "recu-fictif",
    isCurrent: () => session === revision,
    async acknowledge() { acknowledged += 1; }
  });
  const reset = () => { resetCount += 1; };

  const delayed = confirm("Opération soumise.", receipt(1), reset);
  session = 2;
  load.resolve();
  await delayed;
  assert.deepEqual(displayed, []);
  assert.equal(acknowledged, 0);
  await confirm("Opération soumise.", receipt(1), reset);
  assert.equal(resetCount, 1);

  load = Promise.withResolvers();
  const failing = confirm("Opération soumise.", receipt(2), reset);
  session = 3;
  load.reject(new Error("Ancien chargement en échec"));
  await failing;
  assert.deepEqual(displayed, []);
  assert.equal(acknowledged, 0);

  load = Promise.withResolvers();
  const resumed = confirm("Opération soumise.", receipt(3), reset);
  load.resolve();
  await resumed;
  assert.deepEqual(displayed, ["Opération soumise. Reçu : recu-fictif"]);
  assert.equal(acknowledged, 1);
  assert.equal(resetCount, 3);
});

test("les neuf écritures passent par la passerelle et le reçu suit la création après rechargement", async () => {
  const html = readFileSync(new URL("../finance.html", import.meta.url), "utf8");
  const pathways = [...html.matchAll(/await writeFinanceRegister\("(finance\w+)"/g)].map(match => match[1]);
  assert.deepEqual(pathways.sort(), [
    "financeAccounts", "financeBudgets", "financeBudgets", "financeReconciliations", "financeReconciliations",
    "financeTransactions", "financeTransactions", "financeTransfers", "financeTransfers"
  ]);
  const source = html.slice(html.indexOf("const financeServerDerived"), html.indexOf("function dateLabel"));
  let nextId = 0;
  const sends = [];
  const actor = { uid: "agent-fictif", getIdToken: async () => "jeton" };
  const auth = { currentUser: actor };
  const persisted = new Map();
  const context = () => ({
    window: { WAT_FINANCE_REGISTER_STAGING: true },
    user: actor, financeSession: 1,
    WATFirebase: {
      environment: "staging", projectId: "wat-connect-staging", auth,
      db: { collection: assert.fail }
    },
    async attachFinanceApproval(command) {
      return { ...command, approval: { dossierId: "dossier-fictif", revision: 1, evidenceDigest: "a".repeat(64) } };
    },
    async reserveFinanceAttempt(info) {
      const key = JSON.stringify(info);
      if (!persisted.has(key)) persisted.set(key, "tentative-" + ++nextId);
      return { id: persisted.get(key), acknowledge: async () => { persisted.delete(key); } };
    },
    async fetch(url, options) {
      assert.match(url, /^https:\/\/wat-connect-staging\..+\/api\/finance\/register$/);
      assert.equal(options.headers.Authorization, "Bearer jeton");
      sends.push(JSON.parse(options.body));
      if (sends.length === 1) throw new Error("réponse perdue");
      return { ok: true, json: async () => ({ ok: true, receipt: { id: sends.at(-1).id, collection: sends.at(-1).collection } }) };
    }
  });
  const write = vm.runInNewContext(source + "\nwriteFinanceRegister", context());
  const data = { name: "Caisse de recette", createdBy: "agent-fictif", status: "actif" };
  await assert.rejects(write("financeAccounts", data), /réponse perdue/);
  const reloaded = vm.runInNewContext(source + "\nwriteFinanceRegister", context());
  const receipt = await reloaded("financeAccounts", data);
  assert.equal(nextId, 1);
  assert.deepEqual(sends[0], sends[1]);
  assert.deepEqual(sends[0].payload, { name: data.name });
  assert.equal(sends[0].approval.dossierId, "dossier-fictif");
  assert.equal(receipt.id, "tentative-1");
  assert.equal(persisted.size, 1);
  await receipt.acknowledge();
  assert.equal(persisted.size, 0);
  actor.getIdToken = async () => { auth.currentUser = { uid: "nouveau-compte" }; return "jeton"; };
  await assert.rejects(write("financeAccounts", data), /Session Finance expirée/);
  assert.equal(sends.length, 2);
  auth.currentUser = actor;
  const unapproved = vm.runInNewContext(source + "\nwriteFinanceRegister", {
    ...context(), attachFinanceApproval: async () => null
  });
  await assert.rejects(unapproved("financeAccounts", data), /Dossier d’approbation Finance requis/);
  assert.equal(sends.length, 2);
  const wrongProject = context();
  wrongProject.WATFirebase.projectId = "wat-connect";
  const refuse = vm.runInNewContext(source + "\nwriteFinanceRegister", wrongProject);
  await assert.rejects(refuse("financeAccounts", data), /Projet Firebase hors recette Finance/);
  assert.equal(sends.length, 2);

  const restored = context();
  restored.window.WAT_FINANCE_REGISTER_STAGING = false;
  restored.WATFirebase.projectId = "wat-connect";
  let directWrites = 0;
  restored.WATFirebase.db.collection = name => ({
    add: payload => {
      assert.equal(name, "financeAccounts");
      assert.equal(payload, data);
      directWrites++;
    }
  });
  const legacy = vm.runInNewContext(source + "\nwriteFinanceRegister", restored);
  await legacy("financeAccounts", data);
  assert.equal(directWrites, 1);
});
