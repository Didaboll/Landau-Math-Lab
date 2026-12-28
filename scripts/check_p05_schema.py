"""P05 full standard JSON Schema shape check; requires jsonschema >=4.18.
Run from any directory. Synthetic fixtures only, no real user progress."""
from pathlib import Path
import copy, json
from jsonschema import Draft202012Validator
root = Path(__file__).resolve().parents[1]
def read(path):
    return json.loads((root/path).read_text(encoding="utf-8"))
schema = read("schemas/v1/landau.schema.json")
Draft202012Validator.check_schema(schema)
v = Draft202012Validator(schema)
fixtures = read("tests/fixtures/p05/examples.json")
cases = read("tests/fixtures/p05/cases.json")
for case in cases:
    data = copy.deepcopy(fixtures[case["base"]])
    for patch in case["patches"]:
        target = data
        for key in patch["path"][:-1]:
            target = target[key]
        target[patch["path"][-1]] = patch["value"]
    expected_shape = case.get("phase") != "shape"
    assert v.is_valid(data) == expected_shape, case["name"]
print(f"{len(cases)} standard Draft2020-12 structural checks passed; semantic cases require Node fixture checker.")
