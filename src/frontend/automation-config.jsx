import { invoke, view } from '@forge/bridge';
import ForgeReconciler, { Code, HelperMessage, Label, Lozenge, SectionMessage, Select, Stack, Text, TextArea, Textfield, useProductContext } from '@forge/react';
import React, { useEffect, useState } from 'react';

// The rule stores an operation name and parameters, never a credential.
// The list holds the operations the person editing the rule may call; if it cannot be loaded, the name can be typed.
function Config({ initial }) {
  const [values, setValues] = useState(initial);
  const [ops, setOps] = useState(null); // null while loading; [] if none; 'unavailable' if the list could not load
  const [paramsKey, setParamsKey] = useState(0); // remounts the parameters box when a template fills it
  useEffect(() => {
    invoke('myOperations').then(setOps, () => setOps('unavailable'));
  }, []);
  const update = (patch) => {
    const next = { ...values, ...patch };
    setValues(next);
    // Always submit, so clearing a value replaces what the rule had stored.
    view.submit({ operation: next.operation.trim(), params: next.params });
  };
  const list = Array.isArray(ops) ? ops : [];
  const chosen = list.find((o) => o.name === values.operation);
  const options = list.map((o) => ({ label: o.description ? `${o.name} · ${o.description}` : o.name, value: o.name }));
  let jsonProblem = null;
  if (values.params.trim()) {
    try {
      JSON.parse(values.params);
    } catch {
      jsonProblem = 'This is not valid JSON yet: use double quotes around names and values, e.g. {"ticket": "{{issue.key}}"}.';
    }
  }
  return (
    <Stack space="space.150">
      <Label labelFor="operation">Operation</Label>
      {ops === 'unavailable' ? (
        <>
          <Textfield id="operation" defaultValue={initial.operation} onChange={(e) => update({ operation: e.target.value })} />
          <HelperMessage>The name of an operation an admin defined in Keybroker.</HelperMessage>
        </>
      ) : (
        <>
          <Select
            inputId="operation"
            isLoading={ops === null}
            options={options}
            value={options.find((o) => o.value === values.operation) ?? null}
            placeholder={ops === null ? 'Loading your operations…' : 'Choose an operation'}
            onChange={(o) => {
              const op = list.find((x) => x.name === o.value);
              // A fresh choice starts from the operation's template; parameters typed for this operation are kept.
              const params = values.params.trim() && values.operation === o.value ? values.params : op?.template ?? '';
              update({ operation: o.value, params });
              setParamsKey((k) => k + 1);
            }}
          />
          {Array.isArray(ops) && !ops.length && (
            <SectionMessage appearance="warning">
              <Text>You are not on the list of anyone allowed to call a Keybroker operation. A Jira admin adds you in Settings → Marketplace apps → Keybroker. The rule runs as its owner.</Text>
            </SectionMessage>
          )}
          {values.operation && Array.isArray(ops) && !chosen && (
            <SectionMessage appearance="warning">
              <Text>{`This rule names "${values.operation}", which is not an operation you may call. Choose another, or ask a Jira admin.`}</Text>
            </SectionMessage>
          )}
        </>
      )}
      {chosen && (
        <Stack space="space.050">
          <Text>{`${chosen.method}${chosen.approval ? ' · agents need approval; this rule runs directly' : ''}`}</Text>
          <Text>{chosen.hints.length ? 'Parameters this rule can supply:' : 'This operation takes no parameters.'}</Text>
          {chosen.hints.map((h) => (
            <Text key={h.name}>
              <Code>{h.name}</Code> {h.accepts} {h.required ? <Lozenge>required</Lozenge> : <Lozenge appearance="default">optional</Lozenge>}
            </Text>
          ))}
        </Stack>
      )}
      <Label labelFor="params">Parameters (JSON, smart values allowed)</Label>
      <TextArea key={paramsKey} id="params" defaultValue={values.params} onChange={(e) => update({ params: e.target.value })} />
      {jsonProblem ? <HelperMessage>{jsonProblem}</HelperMessage> : <HelperMessage>{'For example {"ticket": "{{issue.key}}"}. Leave empty if the operation takes none.'}</HelperMessage>}
      <Text>The credential stays in Keybroker. This rule only names the operation.</Text>
    </Stack>
  );
}

function App() {
  const context = useProductContext();
  if (!context) return <Text>Loading…</Text>;
  const inputs = context.extension?.data?.inputs ?? {};
  return <Config initial={{ operation: inputs.operation ?? '', params: inputs.params ?? '' }} />;
}

ForgeReconciler.render(<App />);
