import { Router } from "express";
import { authMiddleware, requireProjectRole } from "../auth.js";
import { addActivity } from "../activity.js";
import { backupDatabase } from "../dbBackup.js";
import { getPrdReview, savePrdReview } from "../prdReviews.js";

import {reviewSpacesRouter} from './reviewSpaces.js';

export const prdReviewRouter=Router({mergeParams:true});
prdReviewRouter.use(authMiddleware);
prdReviewRouter.use("/spaces",reviewSpacesRouter);

prdReviewRouter.get("/",requireProjectRole("owner","editor","viewer"),(req,res)=>{
  res.json({document:getPrdReview(req.params.projectId)});
});

prdReviewRouter.put("/",requireProjectRole("owner","editor"),(req,res)=>{
  const document=savePrdReview(req.params.projectId,String(req.body?.content||""),req.user!.id);
  addActivity(req.params.projectId,req.user!.id,"prd_review_update","更新需求评审");
  backupDatabase("prd-review-update");
  res.json({document});
});
