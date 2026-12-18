"""Check the bundled theme and, optionally, its pinned Keycloak parent template."""

import argparse
import json
from pathlib import Path
import re
import sys
import zipfile


ROOT = Path(__file__).resolve().parents[1]
THEME = ROOT / "themes" / "hust-modern-keio" / "login"
RESOURCES = THEME / "resources"
BRANDING = re.compile(r'    <aside id="kc-header".*?</aside>\n', re.S)
PARENT_BRANDING = re.compile(r'    <header id="kc-header".*?</header>\n', re.S)
NOTICE = re.compile(r'            <#if pageId == "login">.*?</#if>\n', re.S)
UPSTREAM = "theme/keycloak.v2/login/template.ftl"


def properties(path):
    return dict(
        line.split("=", 1)
        for line in path.read_text(encoding="utf-8").splitlines()
        if line and not line.startswith("#")
    )


def check_theme(parent_jar):
    realm = json.loads((ROOT / "realm/hust-sso-lab-realm.json").read_text(encoding="utf-8"))
    config = properties(THEME / "theme.properties")
    assert config["parent"] == "keycloak.v2"
    assert config["styles"].split() == ["css/styles.css", "css/fonts.css", "css/modern-keio-refined.css"]
    for required in config["styles"].split()[1:]:
        assert (RESOURCES / required).is_file(), required
    assert realm["loginTheme"] == THEME.parent.name
    assert realm["internationalizationEnabled"] and realm["defaultLocale"] == "vi"
    assert set(realm["supportedLocales"]) == set(config["locales"].split(","))

    assert sorted(p.name for p in THEME.glob("*.ftl")) == ["template.ftl"]
    template = (THEME / "template.ftl").read_text(encoding="utf-8")
    keys = set(re.findall(r'msg\("(hust[^"]+)"\)', template))
    for locale in realm["supportedLocales"]:
        messages = properties(THEME / f"messages/messages_{locale}.properties")
        assert keys.issubset(messages), (locale, keys - messages.keys())
        if locale == "vi":
            for state in ("Temporarily", "Permanently"):
                assert messages[f"account{state}DisabledMessage"] == messages["invalidUserMessage"]
                assert messages[f"account{state}DisabledMessageTotp"] == messages["invalidTotpMessage"]

    for path in (RESOURCES / "css").glob("*.css"):
        contents = path.read_text(encoding="utf-8")
        for href in re.findall(r"url\(['\"]?([^)'\" ]+)", contents):
            asset = (path.parent / href).resolve()
            assert asset.is_relative_to(RESOURCES) and asset.is_file(), href
    assert (RESOURCES / "fonts/OFL.txt").is_file()

    if parent_jar:
        with zipfile.ZipFile(parent_jar) as jar:
            parent = jar.read(UPSTREAM).decode().replace("\r\n", "\n")
        candidate = template.split("-->\n", 1)[1]
        candidate, branding = BRANDING.subn("    <!-- brand -->\n", candidate)
        candidate, notice = NOTICE.subn("", candidate)
        parent, parent_branding = PARENT_BRANDING.subn("    <!-- brand -->\n", parent)
        assert (branding, notice, parent_branding) == (1, 1, 1)
        parent = re.sub(r"[ \t]+(?=\n|$)", "", parent)
        assert candidate == parent, "Unexpected change to Keycloak's layout, controls, or scripts"


if __name__ == "__main__":
    if sys.flags.optimize:
        raise SystemExit("Run this regression check without Python optimization.")
    parser = argparse.ArgumentParser()
    parser.add_argument("--parent-jar", type=Path)
    check_theme(parser.parse_args().parent_jar)
    print("PASS theme wiring, local assets, locale messages and optional parent layout")
