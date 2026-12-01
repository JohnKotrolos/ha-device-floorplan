"""0.14.9.29: a walrus inside a comprehension binds in the enclosing function. Fail when such a name is also
bound elsewhere in the same function (the 0.14.9.26 crash: `src` overwritten by `{src for … if (src := …)}`)."""
import ast
import pathlib

root = pathlib.Path(__file__).resolve().parent.parent / "custom_components" / "device_floorplan"
fails = 0
for f in sorted(root.glob("*.py")):
    tree = ast.parse(f.read_text())
    for fn in [n for n in ast.walk(tree) if isinstance(n, (ast.FunctionDef, ast.AsyncFunctionDef))]:
        comp_walrus, other = {}, set()
        for node in ast.walk(fn):
            if isinstance(node, (ast.ListComp, ast.SetComp, ast.DictComp, ast.GeneratorExp)):
                for w in ast.walk(node):
                    if isinstance(w, ast.NamedExpr):
                        comp_walrus[w.target.id] = w.lineno
        for node in ast.walk(fn):
            if isinstance(node, ast.Name) and isinstance(node.ctx, ast.Store):
                other.add(node.id)
            if isinstance(node, ast.arg):
                other.add(node.arg)
        # names stored by the comprehension's own loop targets don't leak; only walrus targets do
        for name, line in comp_walrus.items():
            plain = sum(1 for n in ast.walk(fn) if isinstance(n, ast.Name) and isinstance(n.ctx, ast.Store) and n.id == name)
            walrus = sum(1 for n in ast.walk(fn) if isinstance(n, ast.NamedExpr) and n.target.id == name)
            if plain > walrus or any(isinstance(a, ast.arg) and a.arg == name for a in ast.walk(fn)):
                print(f"FAIL {f.name}:{line} walrus `{name}` in a comprehension also names another variable in {fn.name}")
                fails += 1
print("PASS no comprehension walrus overwrites a variable" if not fails else "")
print("fails:", fails)
