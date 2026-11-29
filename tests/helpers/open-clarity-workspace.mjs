import assert from 'node:assert/strict';
import path from 'node:path';
import {stableOnecPracticeGeometry} from './cpp-clarity-flowchart-geometry.mjs';

export async function openClarityWorkspace(root) {
  assert.equal(await root.locator('#editor').isVisible(), false);
  await root.locator('[data-action="lab-window"]').click();
  const dialog = root.locator('.gold-work-dialog[open]');
  await dialog.waitFor();
  const editTab = dialog.locator('[data-gold-work-tab="editor"]');
  if (await editTab.isVisible()) await editTab.click();
  await dialog.locator('#editor').waitFor();
  return dialog;
}

export async function closeClarityWorkspace(root, dialog) {
  await dialog.locator('[data-gold-work-close]').click();
  await dialog.waitFor({state:'detached'});
  assert.equal(await root.locator('#editor').isVisible(), false);
}

export async function openWorkspaceReference(dialog){
 const taskTab=dialog.locator('[data-gold-work-tab="task"]');
 if(await taskTab.isVisible())await taskTab.click();
 const reference=dialog.locator('[data-lab-reference]');
 assert.equal(await reference.getAttribute('open'),null);
 await reference.locator('summary').click();
 await reference.locator('[data-reference-source] code').waitFor();
}

export async function checkOnecWorkSurfaces(root,page,out,filename,ownCode,reportValue){
 const dialog=await openClarityWorkspace(root);
 assert.equal(await dialog.evaluate(node=>node.matches(':modal')),true);
 assert.equal(await dialog.locator('[data-r3-report]').count(),0,'The report is outside the modal editor');
 const geometry=await root.evaluate(stableOnecPracticeGeometry);
 assert.equal(geometry.highlightPosition,'absolute');
 assert.equal(geometry.editorPosition,'absolute');
 assert.equal(geometry.stylesheetImported,true);
 assert.ok(geometry.editor.width>0&&geometry.editor.height>0);
 assert.ok(geometry.highlight.width>0&&geometry.highlight.height>0);
 assert.ok(geometry.studio.width>0&&geometry.studio.height>0);
 assert.equal(geometry.sourceValue,ownCode);
 await page.screenshot({path:path.join(out,filename+'-editor.png')});
 await closeClarityWorkspace(root,dialog);

 const report=root.locator('[data-r3-report]');
 await report.evaluate(node=>node.scrollIntoView({block:'center',behavior:'instant'}));
 const reportGeometry=await report.evaluate(node=>{
  const bounds=el=>{const box=el.getBoundingClientRect();return {x:box.x,y:box.y,right:box.right,bottom:box.bottom,width:box.width,height:box.height};};
  const rect=bounds(node),stage=node.getRootNode();
  const x=(rect.x+rect.right)/2,y=(Math.max(rect.y,0)+Math.min(rect.bottom,innerHeight))/2;
  const target=stage.elementFromPoint(x,y);
  return {rect,save:bounds(stage.querySelector('[data-r3-record]')),value:node.value,reachable:target===node||node.contains(target),viewportWidth:innerWidth};
 });
 assert.equal(reportGeometry.value,reportValue);
 assert.ok(reportGeometry.rect.width>0&&reportGeometry.rect.height>0&&reportGeometry.save.width>0);
 assert.ok(reportGeometry.rect.x>=-1&&reportGeometry.rect.right<=reportGeometry.viewportWidth+1);
 assert.equal(reportGeometry.reachable,true,'The report can receive input after closing the modal');
 await page.screenshot({path:path.join(out,filename+'.png')});
 return {editor:geometry.editor,highlight:geometry.highlight,studio:geometry.studio,stage:geometry.stage,
  highlightPosition:geometry.highlightPosition,editorPosition:geometry.editorPosition,stylesheetImported:geometry.stylesheetImported,
  sourceValue:geometry.sourceValue,report:reportGeometry.rect,save:reportGeometry.save,reportValue:reportGeometry.value,
  reportReachable:reportGeometry.reachable,visibleSurfacesSeparated:true,stableFrames:geometry.stableFrames};
}
