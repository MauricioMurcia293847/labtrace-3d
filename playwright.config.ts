import {defineConfig} from '@playwright/test';
export default defineConfig({
 testDir:'./tests/browser',fullyParallel:true,workers:2,retries:0,
 reporter:[['list'],['json',{outputFile:'test-results/browser-results.json'}]],
 outputDir:'test-results/artifacts',
 use:{baseURL:'http://127.0.0.1:3100',headless:true,channel:'msedge',trace:'retain-on-failure',screenshot:'only-on-failure'},
 webServer:[
 {command:'npm.cmd run start -- --hostname 127.0.0.1 --port 3100',url:'http://127.0.0.1:3100/login',reuseExistingServer:false,timeout:60000,env:{NEXT_PUBLIC_SUPABASE_URL:'',NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:'',MONGODB_URI:'',MONGODB_DB:'labtrace',NEXT_TELEMETRY_DISABLED:'1'}},
 {command:'node node_modules/next/dist/bin/next dev tests/scene-app --hostname 127.0.0.1 --port 3101',url:'http://127.0.0.1:3101',reuseExistingServer:false,timeout:60000,env:{NEXT_TELEMETRY_DISABLED:'1'}}
 ]
});
