import runpy
from copy import deepcopy

module = runpy.run_path("precontrole-c8.py")
fixture = dict(Name="/c8-tx-01", Image=module["IMAGE"], State=dict(Status="created", Running=False),
               Config=dict(User="1000:1000", Env=["PATH=/bin"]), Mounts=[],
               HostConfig=dict(NetworkMode="none", PublishAllPorts=False, PortBindings={}, Privileged=False,
                  CapDrop=["ALL"], CapAdd=[], Binds=[], Devices=[], ReadonlyRootfs=True, LogConfig=dict(Type="none"),
                  PidMode="", IpcMode="private", Tmpfs={"/tmp": "rw"}))
check = module["verifier"]
assert check(fixture)
for key, value in dict(NetworkMode="bridge", Binds=["/src:/src"], Privileged=True, CapAdd=["NET_ADMIN"],
                        LogConfig=dict(Type="json-file"), ReadonlyRootfs=False, Tmpfs={}, PidMode="host").items():
    changed=deepcopy(fixture)
    changed["HostConfig"][key]=value
    assert not check(changed)
for key,value in dict(User="0",Env=["GITHUB_TOKEN=fictif"]).items():
    changed=deepcopy(fixture)
    changed["Config"][key]=value
    assert not check(changed)
assert not check(dict(fixture,Image="autre"))
print("C8 • configuration fictive et onze refus statiques")
