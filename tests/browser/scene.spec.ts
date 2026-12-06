import {test,expect} from '@playwright/test';
const sceneURL='http://127.0.0.1:3101';
test('motor real: contexto WebGL, etiquetas, selección y cámara',async({page},testInfo)=>{
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(sceneURL);
 await expect(page.getByRole('button',{name:'PRUEBA-PC-01',exact:true})).toBeVisible({timeout:30000});
 const canvas=page.locator('canvas');await expect(canvas).toBeVisible();
 const renderer=await canvas.evaluate((element:HTMLCanvasElement)=>{const gl=element.getContext('webgl2')??element.getContext('webgl');return gl?{version:gl.getParameter(gl.VERSION),width:gl.drawingBufferWidth,height:gl.drawingBufferHeight}:null;});
 expect(renderer).not.toBeNull();expect(renderer?.width).toBeGreaterThan(0);
 await page.getByRole('button',{name:'PRUEBA-PC-02',exact:true}).click();
 await expect(page.getByLabel('Selección de prueba')).toHaveText('20000000-0000-4000-8000-000000000002');
 await expect(page.getByRole('button',{name:'PRUEBA-PC-02',exact:true})).toHaveClass(/selected/);
 const box=await canvas.boundingBox();if(!box)throw new Error('Canvas sin dimensiones');
 await page.mouse.move(box.x+box.width/2,box.y+box.height/2);await page.mouse.down();await page.mouse.move(box.x+box.width/2+80,box.y+box.height/2+30,{steps:10});await page.mouse.up();await page.mouse.wheel(0,150);
 await page.getByRole('button',{name:'Restablecer cámara'}).click();
 await expect(page.getByRole('button',{name:'PRUEBA-PC-01',exact:true})).toBeVisible();
 expect(errors).toEqual([]);
 await testInfo.attach('contexto-webgl-local',{body:JSON.stringify(renderer),contentType:'application/json'});
 await page.screenshot({path:testInfo.outputPath('motor-3d-fixture-local.png')});
});
test('motor muestra alternativa explícita sin WebGL',async({page})=>{
 await page.addInitScript(()=>{const original=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(this:HTMLCanvasElement,...args:Parameters<typeof original>){if(String(args[0]).startsWith('webgl')||String(args[0])==='experimental-webgl')return null;return original.apply(this,args);} as typeof original;});
 await page.goto(sceneURL);
 await expect(page.getByText('No se pudo iniciar WebGL')).toBeVisible({timeout:30000});
 await expect(page.getByText('Utiliza la vista de listado para consultar los mismos datos.')).toBeVisible();
});
