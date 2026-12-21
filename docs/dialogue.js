/* Plain-language paraphrases of tool calls and their observed replies.
   The third column describes the following request, not a hidden intention. */
(() => {
'use strict';
const opening = {
 7:['Survey the whole scan','Show the same nine axial slices in T1, T1ce, T2 and FLAIR.','Here are all four sequences, aligned by slice.','Look closer at the central region from the side.'],
 14:['Narrow the field','Crop the central region and show seven sagittal sections.','The crop is ready in all four sequences.','Return to axial slices, this time with a tighter crop.'],
 21:['Compare three sequences','Show T1ce, T2 and FLAIR at 13 positions from z = 40 to 76.','Each row shows the same position across three sequences.','Check the same region from the front.'],
 28:['Change the angle','Show nine coronal slices through this region.','Here are the three sequences at each coronal position.','Measure the signal in two parts of the scan.'],
 35:['A rejected request','Measure the signal in the central and lateral regions.','The program did not run. A public explanation of the request is required.','Retry the measurement with an explanation.'],
 40:['Measure the signal','Compare signal intensities in the two regions across all four sequences.','The median T2 signal is 758 in the central region and 237 in the lateral region.','Check the upper and lower limits of the region.'],
 45:['Inspect both ends','Show the slices near both ends of the region on T1, T1ce and T2.','Here are two groups of five slices, at z = 41–45 and 70–74.','Compare the signal before and after contrast.'],
 52:['Compare intensities','Measure how T1ce differs from T1 in the surrounding tissue.','The local intensity relationship varies across the sampled levels.','Combine local contrast with a coarse outline to build a mask.'],
 57:['Build a first mask','Interpolate the outline, refine it with a 3D graph cut and label enhancing tissue.','The first mask covers 15,697 voxels. Of those, 12,475 are labeled as enhancing tissue.','Check the mask on the original images.'],
 62:['Check the first mask','Overlay the first mask on ten axial slices across three sequences.','Here is the same prediction on T1ce, T2 and FLAIR.','Inspect the same mask from the side.'],
 69:['Inspect the side view','Show the first mask on seven sagittal slices.','The sagittal overlays are ready. The saved mask is unchanged.','Revise the ends of the mask and adjust the enhancement cutoff.'],
 76:['Revise the mask','Update the boundary slices and raise the initial enhancement cutoff from 89 to 100.','The revised mask contains 15,731 voxels, 34 more than the first.','Inspect this revision on eight axial slices.'],
 81:['Check the revision','Overlay the revised mask on T1ce, T2 and FLAIR.','Here is the second version at all eight positions.','Submit the version just reviewed.'],
 88:['Submit the revision','Submit the second mask on the original T1 grid.','The volume passed the geometry and label checks. The second mask was submitted.']
};
const hippocampus={
 'Free/22':['Map the scan','Group the coronal slices into four image grids.','The program created four grids at different positions along the hippocampus.'],
 'Free/27':['Inspect the posterior region','Open the first coronal grid.','Here are 12 sections at y = 1–14.'],
 'Free/34':['Inspect the middle region','Open the middle coronal grid.','Here are 12 sections at y = 16–32.'],
 'Free/41':['Inspect the anterior region','Show the anterior coronal grid.','The grid covers y = 33–44.'],
 'Free/48':['Change the plane','Arrange 12 axial views in a grid.','The axial grid is ready.'],
 'Free/53':['Read the axial grid','Open the axial grid.','Here are the 12 axial sections together.'],
 'Free/60':['Check from the side','Prepare ten sagittal views.','The ten views are arranged in two columns.'],
 'Free/65':['Read the sagittal grid','Open the sagittal grid.','The grid shows the selected sections from x = 7 to 25.'],
 'Free/72':['Inspect the edge','Show the last coronal grid.','Here are the sections at the end of the sampled range.'],
 'Free/79':['Sample the image values','Print a compact map of signal values at ten coronal positions.','The program returned a text map for each sampled position.'],
 'Adaptive/28':['Group the slices','Make three coronal grids for the posterior, middle and anterior regions.','All three grids are ready.'],
 'Adaptive/34':['Inspect the posterior region','Open the posterior grid.','Here are 12 coronal views spanning y = 2–16.'],
 'Adaptive/41':['Inspect the middle region','Show the middle grid.','The nine views span y = 18–30.'],
 'Adaptive/48':['Inspect the anterior region','Show the anterior grid.','The twelve views span y = 31–45.'],
 'Adaptive/55':['Change the plane','Group 12 sagittal views into a grid.','The program assembled four rows of three views.'],
 'Adaptive/61':['Inspect the sagittal grid','Show the side views together.','The sagittal grid covers x = 8–30.'],
 'Adaptive/68':['Inspect available tools','Show the functions for contour interpolation, graph cuts and partitioning.','All three function definitions are available.','Apply a graph cut and partition the result.']
};
const task={P:'tumor',T:'tumor',W:'white matter lesion',B:'tissue',I:'stroke lesion',H:'hippocampal'};
const names={render_slices:'Inspect the scan',render_overlay:'Check the mask',execute_python:'Run a measurement',view_image:'Inspect a custom view',finish:'Submit the result'};
const has=(s,k)=>s.events.some(e=>e[0]===k);
const saveNo=s=>s.events.find(e=>e[0]==='candidate_saved')?.[1]?.split('-').pop();
const phrase=ls=>ls.length<2?ls.join(''):ls.slice(0,-1).join(', ')+' and '+ls.at(-1);
const seq=s=>phrase((s.image?.labels||s.sequences||[]).map(v=>v.replace('T1CE','T1ce')));
const count=x=>x.toLocaleString('en-US');
function tools(s){
 const labels={graph_cut:'graph cut',contour_field:'contour interpolation',split_head:'head partitioning',robust_standardize:'intensity normalization',seed_growth:'seed growth',region_growing:'region growing',threshold:'thresholding'};
 return [...new Set(Array.from((s.response||'').matchAll(/COMPONENT_CALL\s+(\w+)/g),m=>labels[m[1]]).filter(Boolean))];
}
function errorText(s){
 const m=s.response||'';
 if(m.includes('rationale'))return 'A public explanation is required. The program did not run.';
 if(m.includes('PNG'))return 'The image does not meet the PNG requirement. No view was delivered.';
 if(m.includes('IndexError'))return 'The program tried to read an index outside the array. No valid result was returned.';
 if(m.includes('SyntaxError'))return 'Python could not parse this program. The run stopped at a syntax error.';
 if(m.includes('TypeError'))return 'The calculation failed when the program tried to round a Boolean value.';
 return 'The request failed. No result is shown for this step.';
}
function customName(s){
 const file=s.request.replace(/^Open /,'').replace(/\.[a-z0-9]+$/i,'');
 const tag=file.replace(/([a-z])([A-Z])/g,'$1 $2').replace(/[_-]/g,' ');
 const lex={t1:'T1',t1ce:'T1ce',t2:'T2',flair:'FLAIR',adc:'ADC',dwi:'DWI',sag:'sagittal',ax:'axial',cor:'coronal'};
 return tag.split(' ').map(x=>lex[x.toLowerCase()]||x.toLowerCase()).join(' ');
}
function question(r,s){
 const name=r.caseKey[0],m=s.image,save=saveNo(s),isClass='OSG'.includes(name),code=s.code||'';
 if(s.tool==='finish'){
   if(isClass)return r.unscored?'Submit the analysis without a class prediction.':'Submit the predicted class and its score.';
   return r.submitted?'Submit mask version '+r.submitted+'.':'Submit the selected mask for evaluation.';
 }
 if(s.tool==='view_image'){
  const text=customName(s);
  const key={'saggrid':'sagittal grid','axgrid':'axial grid','axmap':'axial map','corgrid':'coronal grid','post':'posterior view','ant':'anterior view','mid':'middle section','sagittal':'sagittal view','axial':'axial view','coronal':'coronal view','flgr':'FLAIR grid','t1 borders':'T1 boundary views','posterior':'posterior section','anterior':'anterior section','sag grid':'sagittal grid','post grid':'posterior grid','ant grid':'anterior grid','mid grid':'middle grid','headgrid':'head grid','body':'body region','head':'head region','tail':'tail region','basalT1':'basal T1 region'};
  return key[text]?'Show the '+key[text]+'.':'Open the saved view “'+text+'”.';
 }
 if(m){
   const n=m.rows,what=n+' '+m.plane+' '+(n===1?'slice':'slices');
   return (s.tool==='render_overlay'?'Overlay the mask on ':'Show ')+what+' in '+seq(s)+'.';
 }
 if(s.tool==='render_slices')return 'Render the requested '+(s.plane||'MRI')+' slices.';
 if(s.request.includes('Convert image'))return 'Save a PNG copy of the image.';
 if(s.request.includes('classification'))return r.unscored?'Record that no class was predicted.':'Save the class prediction and scores.';
 if(s.format==='JSON'&&!save&&s.request.includes('stats'))return 'Measure the signal distribution inside this sampling box.';
 if(save){
   const target=task[name]||'target';
   if(r.caseKey==='H1')return {Free:'Interpolate the contour distances, refine the boundary and divide the hippocampus.',Fixed:'Run the fixed contour pipeline and split the hippocampus at y = 28.',Adaptive:'Use a graph cut, then split the hippocampus into two regions.'}[r.condition];
   if(s.format==='JSON')return 'Apply the fixed pipeline with the selected parameters and save the '+target+' mask.';
   const ops=tools(s);
   if(ops.length)return 'Use '+phrase(ops)+' to produce the '+target+' mask.';
   return (+save===1?'Build the first ':'Revise the ')+target+' mask with this program.';
 }
 if(/getsource|signature\(|__doc__/.test(code))return 'Show the available image processing functions.';
 if(/savefig|imsave|\.save\(|imwrite/.test(code))return 'Prepare a custom image from the scan.';
 if(/percentile|quantile/.test(code))return 'Measure the distribution of intensities in the sampled region.';
 if(/find_objects|regionprops|connectedComponents|\.label\(/.test(code))return 'Measure the connected regions in this volume.';
 if(/median\(|\.mean\(|np.mean/.test(code))return 'Calculate summary values for the sampled data.';
 if(/\.shape|\.header/.test(code))return 'Check the image arrays and their dimensions.';
 return 'Run the analysis program on the current scan.';
}
function response(r,s){
 const m=s.image,save=saveNo(s);
 if(s.status==='error')return errorText(s);
 if(s.tool==='finish'){
  if(r.unscored)return 'The run ended without a scorable prediction.';
  return r.prediction!=null?'The classification result was submitted.':'The mask passed the structural checks and was submitted.';
 }
 if(m){
   if(s.tool==='render_overlay')return 'The saved mask is shown over '+seq(s)+' at the requested positions.';
   if(m.rows===1)return 'Here is the requested slice.';
   return (m.cols===1?'The '+m.labels[0]+' series is ready':'The sequences are aligned by position')+', from slice '+m.slices[0]+' to '+m.slices.at(-1)+'.';
 }
 if(s.customImage)return 'Here is the image saved by the program.';
 if(s.tool==='view_image')return 'The image was delivered. Its preview is unavailable.';
 if(save){
  if(r.caseKey==='H1')return 'The two labels cover '+({Free:'1,942 and 2,111',Fixed:'1,805 and 1,934',Adaptive:'2,008 and 2,067'}[r.condition])+' voxels, respectively.';
  return 'Mask version '+save+' is saved and ready to inspect.';
 }
 if(s.request.includes('classification'))return r.unscored?'No class prediction was saved.':'The classification output is ready for submission.';
 if(s.request.includes('Convert image'))return 'The conversion completed.';
 if(/COMPONENT_CALL/.test(s.response))return 'The requested operations completed.';
 if(/No substantive output|[Ee]xit code 0/.test(s.response))return 'The program finished successfully.';
 if(/def\s+\w+\(/.test(s.response))return 'The sandbox returned the available function definitions.';
 if(/percentile/i.test(s.response))return 'The requested intensity percentiles are available.';
 return 'The calculation finished and returned numerical results.';
}
function connection(r,s,n){
 if(!n)return '';
 if(s.status==='error'&&n.request.includes('Convert image'))return 'Convert the failed image to PNG.';
 if(s.status==='error'&&n.tool===s.tool)return 'Retry the '+(s.tool==='execute_python'?'program':'request')+'.';
 if(saveNo(s)&&n.tool==='render_overlay')return 'Check the saved prediction on '+n.image.plane+' slices.';
 if(n.tool==='finish')return question(r,n);
 if(s.tool==='render_overlay'&&n.tool==='render_overlay'&&n.image)return 'Inspect the mask in the '+n.image.plane+' plane.';
 if(s.image&&n.image&&n.tool==='render_slices'){
  if(s.image.plane!==n.image.plane)return 'Switch to the '+n.image.plane+' plane for '+n.image.rows+' more views.';
  return 'Request '+n.image.rows+' '+n.image.plane+' '+(n.image.rows===1?'slice':'slices')+' in '+seq(n)+'.';
 }
 return question(r,n);
}
window.describeTurn=(run,index)=>{
 const s=run.steps[index],next=run.steps[index+1];
 if(run.caseKey==='P1'&&opening[s.id])return opening[s.id];
 const custom=run.caseKey==='H1'?hippocampus[run.condition+'/'+s.id]:null;
 const forward=run.caseKey==='H1'&&next?hippocampus[run.condition+'/'+next.id]:null;
 if(custom)return [...custom.slice(0,3),custom[3]||forward?.[1]||connection(run,s,next)];
 const title=s.status==='error'?'A failed request':saveNo(s)?'Save the prediction':s.tool==='execute_python'?'Run the program':names[s.tool];
 return [title,question(run,s),response(run,s),forward?.[1]||connection(run,s,next)];
};
window.visualFacts=(run,s)=>{
 const mask=saveNo(s);
 if(s.status==='error')return ['Request unsuccessful',[['Result','No output'],['Next action',s.response.includes('PNG')?'Use PNG':s.response.includes('rationale')?'Add explanation':'Retry']]];
 if(run.caseKey==='P1'&&s.id===52)return ['Median T1ce − 1.2 × T1',[['46','22'],['55','−3'],['61','8'],['69','22']],'Axial level · Local intensity difference'];
 if(run.caseKey==='P1'&&s.id===76)return ['First → revised mask',[['Whole tumor','15,697 → 15,731'],['Enhancing tissue','12,475 → 12,008'],['Initial cutoff','89 → 100']],'Voxel counts and program parameter'];
 if(run.caseKey==='H1'&&mask)return ['Hippocampal labels',[['Label 1',({Free:'1,942',Fixed:'1,805',Adaptive:'2,008'})[run.condition]],['Label 2',({Free:'2,111',Fixed:'1,934',Adaptive:'2,067'})[run.condition]]],'Voxel counts before submission'];
 if(s.request.includes('classification')&&run.classification){
  const vals=run.classification.scores;
  if(vals)return ['Prediction scores',vals.map((x,i)=>[run.caseKey[0]==='G'?'Grade '+['II','III','IV'][i]:'Class '+i,String(x)]),'Recorded model scores'];
  if(run.classification.score_AD!=null)return ['Prediction',[['AD score',String(run.classification.score_AD)]]];
 }
 const ops=tools(s);
 if(mask&&ops.length)return ['Program output',[['Saved mask','Version '+mask],['Operations',phrase(ops)]]];
 if(mask)return ['Program output',[['Saved mask','Version '+mask],['Task',task[run.caseKey[0]]||'Segmentation']]];
 if(s.request.includes('classification')&&run.unscored)return ['Classification',[['Outcome','Unscored']]];
 if(s.code&&/No substantive output|Exit code 0/.test(s.response))return ['Execution complete',[[s.request.includes('classification')?'Classification':'Program','Completed']]];
 return null;
};
})();
