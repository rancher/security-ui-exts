export const PRODUCT_NAME = 'runtimeEnforcer';

export const CHART_REGISTRY_URL = 'oci://dp.apps.rancher.io/charts';
export const DOCKER_CONFIG_JSON_TYPE = '.dockerconfigjson';

export const RESOURCE = {
  POLICY_PROPOSALS: 'runtimeenforcer.kubewarden.io.workloadpolicyproposal',
  ACTIVE_POLICIES:  'runtimeenforcer.kubewarden.io.workloadpolicy',
};

export const EXEC_SOURCE = {
  LEARNED: 'learned',
  MANUAL:  'manual',
} as const;

export type ExecSource = typeof EXEC_SOURCE[keyof typeof EXEC_SOURCE];

export interface ExecutableItem {
  path: string;
  source: ExecSource;
}

export const WORKLOAD_POLICY_KIND = 'WorkloadPolicy';

export const POLICY_MODE = {
  MONITOR: 'monitor',
  PROTECT: 'protect',
};

export interface WorkloadPolicyProposalOwnerReference {
  apiVersion?: string;
  blockOwnerDeletion?: boolean;
  controller?: boolean;
  kind?: string;
  name?: string;
  uid?: string;
}

export interface WorkloadPolicyProposalMetadata {
  creationTimestamp?: string;
  generation?: number;
  name?: string;
  namespace?: string;
  ownerReferences?: WorkloadPolicyProposalOwnerReference[];
  resourceVersion?: string;
  uid?: string;
}

export interface WorkloadPolicyProposalExecutableRules {
  allowed?: string[];
}

export interface WorkloadPolicyProposalContainerRules {
  executables?: WorkloadPolicyProposalExecutableRules;
}

export interface WorkloadPolicyProposalSpec {
  rulesByContainer?: Record<string, WorkloadPolicyProposalContainerRules>;
}

export interface WorkloadPolicyProposal {
  id?: string;
  apiVersion?: string;
  kind?: string;
  metadata?: WorkloadPolicyProposalMetadata;
  spec?: WorkloadPolicyProposalSpec;
}

export const POLICY_CODE = {
  UNKNOWN:       '',
  READY:         'Ready',
  MISSING:       'Missing',
  FAILED:        'Failed',
  TRANSITIONING: 'Transitioning',
} as const;

export type PolicyCode = typeof POLICY_CODE[keyof typeof POLICY_CODE];

export interface PolicyStatus {
  code?: PolicyCode;
  message?: string;
  since?: string;
}

export interface PolicyNodeStatus extends PolicyStatus {
  nodeName?: string;
}

export interface ViolationRecord {
  id?: number;
  lastObservedTimestamp?: string;
  firstObservedTimestamp?: string;
  occurrences?: number;
  podName?: string;
  containerName?: string;
  executablePath?: string;
  foreignRoot?: boolean;
  nodeName?: string;
  action?: string;
  workloadName?: string;
  workloadKind?: string;
}

export interface WorkloadPolicyStatus {
  observedGeneration?: number;
  phase?: string;
  totalNodes?: number;
  successfulNodes?: number;
  transitioningNodes?: number;
  failedNodes?: number;
  nodesTransitioning?: PolicyNodeStatus[];
  nodesWithIssues?: Record<string, PolicyStatus>;
  violationCount?: number;
  activeViolationCount?: number;
  violations?: ViolationRecord[];
}

export interface WorkloadPolicySpec {
  mode?: string;
  rulesByContainer?: Record<string, WorkloadPolicyProposalContainerRules>;
}

export interface WorkloadPolicy {
  id?: string;
  apiVersion?: string;
  kind?: string;
  metadata?: WorkloadPolicyProposalMetadata;
  spec?: WorkloadPolicySpec;
  status?: WorkloadPolicyStatus;
  workloadRef?: {
    workloadName?: string;
    workloadType?: string;
    workloadLocation?: string;
    imageMap?: Record<string, string>;
  };
}

export const RUNTIME_ENFORCER = {
  CONTROLLER: 'suse-security-runtime-enforcer',
  CHART_NAME: 'suse-security-runtime-enforcer',
  SCHEMA:     RESOURCE.POLICY_PROPOSALS,
};

export const CERT_MANAGER_CSI_DRIVER = {
  CONTROLLER: 'cert-manager-csi-driver',
  CHART_NAME: 'cert-manager-csi-driver',
};

export const CERT_MANAGER = {
  CONTROLLER: 'cert-manager',
  CHART_NAME: 'cert-manager',
  SCHEMA:     'cert-manager.io.certificate',
};

export const RUNTIME_ENFORCER_REPOS = {
  CHARTS_REPO:       `${ CHART_REGISTRY_URL }/suse-security-runtime-enforcer`,
  CHARTS_REPO_NAME:  'suse-security-runtime-enforcer',
  INSTALLATION_NAME: 'ssre',
  NAMESPACE:         'cattle-runtime-enforcer-system',
};

export const CERT_MANAGER_CSI_DRIVER_REPOS = {
  CHARTS_REPO:      `${ CHART_REGISTRY_URL }/cert-manager-csi-driver`,
  CHARTS_REPO_NAME: 'cert-manager-csi-driver',
  NAMESPACE:        'cert-manager',
};

export const CERT_MANAGER_REPOS = {
  CHARTS_REPO:      `${ CHART_REGISTRY_URL }/cert-manager`,
  CHARTS_REPO_NAME: 'cert-manager',
  NAMESPACE:        'cert-manager',
};

export const POLICY_STATUS = {
  TRANSITIONING: 'transitioning',
  READY:         'ready',
  FAILED:        'failed',
  MISSING:       'missing',
};

export const DOCUMENTATION_URL = 'https://documentation.suse.com/cloudnative/runtime-enforcer/latest/en/installation/quickstart.html';

export const POLICY_LABEL_KEY = 'runtimeenforcer.kubewarden.io/policy';

export const WORKLOAD_PREFIX = `${ POLICY_LABEL_KEY } :`;

export const PROMOTE_LABEL_KEY = 'runtimeenforcer.kubewarden.io/promote';

export const PROMOTED_FROM_LABEL_KEY = 'runtimeenforcer.kubewarden.io/promoted-from';

export const APPLY_MODE = {
  AUTOMATIC: 'automatic',
  MANUAL:    'manual',
} as const;

export type ApplyMode = typeof APPLY_MODE[keyof typeof APPLY_MODE];

export const WORKLOAD_RESTART_TS_LABEL_KEY = 'kubectl.kubernetes.io/restartedAt';