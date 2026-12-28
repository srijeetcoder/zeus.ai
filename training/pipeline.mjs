import {execFileSync} from "node:child_process";
const run=(cmd,args)=>execFileSync(cmd,args,{stdio:"inherit"});
run("node",["training/import-public-datasets.mjs"]);
run("node",["training/export-dataset.mjs"]);
run("node",["training/kaggle-push.mjs"]);
run("node",["training/status.mjs"]);
