import { activeViolations, allowExecutables } from '../allow';

const createPolicy = (spec: any = {}) => ({
  spec,
  save: jest.fn().mockResolvedValue(undefined),
});

describe('allowExecutables', () => {
  it('creates the nested rulesByContainer/executables/allowed structure when missing', async() => {
    const policy = createPolicy({});

    await allowExecutables(policy, [{ containerName: 'nginx', executablePath: '/usr/bin/curl' }]);

    expect(policy.spec.rulesByContainer).toEqual({ nginx: { executables: { allowed: ['/usr/bin/curl'] } } });
    expect(policy.save).toHaveBeenCalled();
  });

  it('appends to an existing allowed list without duplicating entries', async() => {
    const policy = createPolicy({ rulesByContainer: { nginx: { executables: { allowed: ['/usr/bin/curl'] } } } });

    await allowExecutables(policy, [
      { containerName: 'nginx', executablePath: '/usr/bin/curl' },
      { containerName: 'nginx', executablePath: '/usr/bin/wget' },
    ]);

    expect(policy.spec.rulesByContainer.nginx.executables.allowed).toEqual(['/usr/bin/curl', '/usr/bin/wget']);
  });

  it('handles multiple target containers independently', async() => {
    const policy = createPolicy({});

    await allowExecutables(policy, [
      { containerName: 'nginx', executablePath: '/usr/bin/curl' },
      { containerName: 'sidecar', executablePath: '/usr/bin/wget' },
    ]);

    expect(policy.spec.rulesByContainer).toEqual({
      nginx:   { executables: { allowed: ['/usr/bin/curl'] } },
      sidecar: { executables: { allowed: ['/usr/bin/wget'] } },
    });
  });

  it('restores the previous rules and rethrows when the save fails', async() => {
    const policy = createPolicy({ rulesByContainer: { nginx: { executables: { allowed: ['/usr/bin/curl'] } } } });
    const error = new Error('denied');

    policy.save.mockRejectedValueOnce(error);

    await expect(allowExecutables(policy, [
      { containerName: 'nginx', executablePath: '/usr/bin/wget' },
      { containerName: 'sidecar', executablePath: '/usr/bin/sh' },
    ])).rejects.toBe(error);

    expect(policy.spec.rulesByContainer).toEqual({ nginx: { executables: { allowed: ['/usr/bin/curl'] } } });
  });
});

describe('activeViolations', () => {
  const violations = [
    {
      id: 1, containerName: 'nginx', executablePath: '/usr/bin/curl'
    },
    {
      id: 2, containerName: 'sidecar', executablePath: '/usr/bin/curl'
    },
    {
      id: 3, containerName: 'nginx', executablePath: '/bin/sh'
    },
    {
      id: 4, containerName: 'nginx', executablePath: '/usr/bin/curl', foreignRoot: true
    },
  ];

  it('hides violations whose executable is allowed for their container, except foreign-root ones', () => {
    const policy = {
      spec:   { rulesByContainer: { nginx: { executables: { allowed: ['/usr/bin/curl'] } } } },
      status: { violations },
    };

    expect(activeViolations(policy).map((v) => v.id)).toEqual([2, 3, 4]);
  });

  it('returns every violation when nothing is allowed', () => {
    expect(activeViolations({ spec: {}, status: { violations } })).toEqual(violations);
  });

  it('returns no violations when the policy has no status yet', () => {
    expect(activeViolations({ spec: {} })).toEqual([]);
  });
});
