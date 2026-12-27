// 查询自动布线作业状态
const jobId = __JOBID__;
const st = await eda.pcb_Document.getAutoJobStatus(jobId);
return st;
