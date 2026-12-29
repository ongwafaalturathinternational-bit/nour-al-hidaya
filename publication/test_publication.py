"""Contrôles isolés de la publication. Aucune authentification ou sortie réseau."""
import unittest
from unittest.mock import patch
import publish as p

class TestPublication(unittest.TestCase):
    def setUp(self):
        self.live=p.baseline
        self.events=[]
        self.ok=True
        self.consistent=True
        def info(vid):
            return {"id":vid,"annotations":{"workers/message":"" if vid==p.baseline else p.label(p.releases[int(vid)-80])}}
        def candidate(r):
            self.events.append(("upload",r["version"]))
            return info(str(r["version"]))
        def activate(vid,old,msg):
            self.assertEqual(old,self.live)
            self.events.append(("switch",vid))
            self.live=vid
        def accept(i,vid):
            self.events.append(("receive",vid))
            return self.ok
        patches=patch.multiple(p,releases=[dict(version=80,sha="a"*40),dict(version=81,sha="b"*40)],
            api=lambda path:{"items":[{"id":self.events[-1][0]=="upload" and str(self.events[-1][1]) or self.live if self.events else self.live}]},
            deployed=lambda:self.live,version=info,
            modules=lambda index:True,upload=candidate,activate=activate,
            bindings=lambda x:x["id"]==p.baseline or self.consistent,
            receipt=lambda r:True,receive=lambda i:True,check_served=accept,stage=lambda message:None)
        patches.start()
        self.addCleanup(patches.stop)
        delay=patch.object(p.time,"sleep",return_value=None)
        delay.start()
        self.addCleanup(delay.stop)
    def test_order(self):
        p.publish_batch()
        self.assertEqual(self.events,[("upload",80),("switch","80"),("receive","80"),("upload",81),("switch","81"),("receive","81")])
        self.events.clear()
        p.publish_batch()
        self.assertEqual(self.events,[])
    def test_resume(self):
        self.live="80"
        p.publish_batch()
        self.assertEqual(self.events,[("upload",81),("switch","81"),("receive","81")])
    def test_refuse_binding_change(self):
        self.consistent=False
        with self.assertRaises(ValueError):p.publish_batch()
        self.assertEqual(self.events,[("upload",80)])
    def test_stop_after_failed_receipt(self):
        self.ok=False
        with self.assertRaises(ValueError):p.publish_batch()
        self.assertEqual(self.live,p.baseline)
        self.assertNotIn(("upload",81),self.events)
    def test_no_switch_after_external_change(self):
        with patch.object(p,"deployed",side_effect=[p.baseline,"different"]):
            with self.assertRaises(ValueError):p.publish_batch()
        self.assertFalse(self.events)
if __name__=="__main__":unittest.main()
