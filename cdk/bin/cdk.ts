#!/usr/bin/env node
import * as cdk from 'aws-cdk-lib';
import { IdpApplicationStack110820252037 } from '../lib/cdk-stack';

const app = new cdk.App();
new IdpApplicationStack110820252037(app, 'IdpApplicationStack110820252037', {
  env: {
    account: process.env.CDK_DEFAULT_ACCOUNT,
    region: process.env.CDK_DEFAULT_REGION,
  },
});
