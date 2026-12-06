import {defineConfig} from '@playwright/test';
export default defineConfig({
 testDir:'./tests/live',workers:1,fullyParallel:false,retries:0,timeout:120000,
 reporter:[['list'],['json',{outputFile:'test-results/live-results.json'}]],
 outputDir:'test-results/live-artifacts',
 use:{baseURL:'http://127.0.0.1:3102',channel:'msedge',headless:true,trace:'off',video:'off',screenshot:'off'},
 webServer:[
 {command:'node node_modules/next/dist/bin/next start --hostname 127.0.0.1 --port 3102',url:'http://127.0.0.1:3102/login',reuseExistingServer:false,timeout:60000,env:{NEXT_TELEMETRY_DISABLED:'1'}},
 {command:'node node_modules/next/dist/bin/next start --hostname 127.0.0.1 --port 3103',url:'http://127.0.0.1:3103/login',reuseExistingServer:false,timeout:60000,env:{MONGODB_URI:'mongodb+srv://unreachable.invalid/?retryWrites=true&w=majority',NEXT_TELEMETRY_DISABLED:'1'}},
 {command:'node --env-file=.env.local --import ./scripts/fault-supabase.mjs node_modules/next/dist/bin/next start --hostname 127.0.0.1 --port 3104',url:'http://127.0.0.1:3104/login',reuseExistingServer:false,timeout:60000,env:{NEXT_TELEMETRY_DISABLED:'1'}}
 ]
});
