import { clone } from '@shell/utils/object';
import type { ViolationRecord } from '@runtime-enforcer/types';

export interface AllowTarget {
  containerName: string;
  executablePath: string;
}

// Hide allowed violations until the backend's periodic status sync drops them; allow-listing never resolves foreign-root violations.
export function activeViolations(policy: any): ViolationRecord[] {
  const violations: ViolationRecord[] = policy?.status?.violations || [];

  return violations.filter((violation) => {
    const allowed = policy.spec?.rulesByContainer?.[violation.containerName || '']?.executables?.allowed || [];

    return violation.foreignRoot || !allowed.includes(violation.executablePath);
  });
}

export async function allowExecutables(policy: any, targets: AllowTarget[]): Promise<void> {
  const previousRules = clone(policy.spec.rulesByContainer);
  const rulesByContainer = policy.spec.rulesByContainer ??= {};

  targets.forEach(({ containerName, executablePath }) => {
    const containerRules = rulesByContainer[containerName] ??= {};
    const executables = containerRules.executables ??= {};
    const allowed = executables.allowed ??= [];

    if (!allowed.includes(executablePath)) {
      allowed.push(executablePath);
    }
  });

  try {
    await policy.save();
  } catch (err) {
    // Put the old rules back so the table doesn't show executables the policy doesn't allow.
    policy.spec.rulesByContainer = previousRules;
    throw err;
  }
}
