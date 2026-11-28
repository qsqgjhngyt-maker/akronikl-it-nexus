import assert from 'node:assert/strict';
import {mkdtemp} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createLocalStand} from '../tools/qa-akronikl/local-stand.mjs';

const authFixture=await createLocalStand({
  root:fileURLToPath(new URL('../',import.meta.url)),
  privateDir:await mkdtemp(join(tmpdir(),'nx-python-account-')),
  playwrightModule:process.env.NEXUS_PLAYWRIGHT_MODULE,
  chromePath:process.env.NEXUS_CHROME_PATH,
  headless:true,persistent:false,
});

try {
  const {page,fixture}=authFixture;
  const lesson=fixture.origin+'/index.html#course=python&lesson=python.arithmetic&stage=practice&locale=ru';
  await page.goto(lesson);
  await page.locator('[data-python-open-work]').first().click();
  const editor=page.locator('#editor');
  await editor.fill('print("Nexus Python")\n');
  await page.locator('[data-python-run]').click();
  await page.getByText('Программа завершилась.',{exact:true}).waitFor();
  assert.equal(await page.locator('[data-python-output]').textContent(),'Nexus Python\n');
  await page.locator('[data-python-save-project]').click();
  const saved=page.getByRole('link',{name:'Открыть сохранённую копию'});
  await saved.click();
  await page.waitForURL(/view=project-studio&project=/);
  assert.equal(await editor.inputValue(),'print("Nexus Python")\n');
  await page.locator('#runCode').click();
  await page.locator('#output').getByText('Nexus Python',{exact:false}).waitFor();
  assert.match(await page.locator('#output').textContent(),/Nexus Python/);
  await page.goto(fixture.origin+'/index.html#course=python&lesson=python.exceptions&stage=practice&locale=ru');
  await page.locator('[data-python-open-work]').first().click();
  await editor.fill('int("SYNTHETIC_EXAMPLE_FOR_DIAGNOSTIC")\n');
  await page.locator('[data-python-run]').click();
  await page.locator('[data-python-explain-error]').click();
  const actions=page.locator('[data-ak-brain-actions]');
  await actions.locator('summary').click();
  await actions.locator('[data-ak-brain-intent="diagnostic"]').click();
  const answer=page.locator('[data-ak-brain-answer="diagnostic"]');
  await answer.waitFor();
  assert.match(await answer.textContent(),/При запуске Python сообщил ValueError/);
  assert.doesNotMatch(await answer.textContent(),/SYNTHETIC_EXAMPLE_FOR_DIAGNOSTIC/);
  console.log(JSON.stringify({status:'PASS',syntheticAccount:true,saveCopy:true,studioExecution:true,
    localPythonDiagnostic:true,cloudGeneration:authFixture.status().cloudGeneration}));
} finally {
  await authFixture.close();
}
