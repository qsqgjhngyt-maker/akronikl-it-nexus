import assert from 'node:assert/strict';

export const consolidationRoute = [
  "          if [[ \"${GITHUB_EVENT_NAME:-}\" == pull_request && \"$NEXUS_ROUTE_BRANCH\" == 'feature/nexus-main-consolidation-02-20261201' ]]; then",
  "            NEXUS_CONSOLIDATION_BASE=\"$NEXUS_ROUTE_BASE\" NEXUS_CONSOLIDATION_HEAD=\"$NEXUS_ROUTE_HEAD\" \\",
  "              NEXUS_CONSOLIDATION_EVIDENCE=content-publication-scope.json node tools/check-nexus-consolidation.mjs",
  "            echo 'kind=consolidation-verified' >> \"$GITHUB_OUTPUT\"",
  "            exit 0",
  "          fi",
].join('\n')+'\n';

export function historicalRouting(workflow){
  const parts=workflow.replaceAll('\r\n','\n').split(consolidationRoute);
  assert.equal(parts.length,2,'Ожидается ровно один явно согласованный маршрут консолидации');
  return parts.join('');
}

export const historicalLane = "if: needs.content_scope.outputs.kind == 'historical-release'";

export function historicalFeatureGate(pushBranches) {
  return historicalLane + " && contains(fromJSON('" + JSON.stringify(pushBranches) + "'), github.head_ref || github.ref_name)";
}

export function featureScopedHistoricalWorkflow(before) {
  const normalized = before.replaceAll('\r\n', '\n');
  const pushBranches = /^    branches: \[([^\n]+)\]$/m.exec(normalized);
  assert.ok(pushBranches, 'Пуш исторической проверки привязан к известным веткам');
  const branches = pushBranches[1].split(', ').filter(branch => branch !== 'main');
  return normalized
    .replace(pushBranches[0], '    branches: [' + branches.join(', ') + ']')
    .replaceAll(historicalLane, historicalFeatureGate(branches))
    .replaceAll('runs-on: ubuntu-latest', 'runs-on: ubuntu-24.04');
}
