#!/bin/bash
# Run before every publish: bash tools/stamp.sh
# Gives the site a new version number whenever anything changed, so browsers
# never keep an old copy or mix old files with new ones. Safe to run twice.
set -e
cd "$(dirname "$0")/.."
strip() { perl -ne 'next if /<meta name="version"/; s{\r}{}g; s{\?v=[0-9a-f]{10}}{}g; print' "$1"; }
V=$( { for f in *.html assets/css/*.css assets/js/*.js; do echo "$f"; strip "$f"; done; find images -type f | sort | xargs -d '\n' md5sum; } | md5sum | cut -c1-10)
CHECK='<script>/* always show the newest version */(function(){var v=document.querySelector("meta[name=version]").content,t=Date.now(),k="kfg-version:"+location.pathname;if(!window.fetch||!/^http/.test(location.protocol))return;fetch("version.txt",{cache:"no-store"}).then(function(r){return r.ok?r.text():v}).then(function(n){n=n.trim();if(!/^[0-9a-f]{10}$/.test(n)||n===v||Date.now()-t>5000||sessionStorage.getItem(k)===n)return;sessionStorage.setItem(k,n);return fetch(location.pathname+location.search,{cache:"reload"}).then(function(r){if(r.ok)location.reload()})}).catch(function(){})})();</script>'
export V CHECK
for f in *.html; do
  perl -0pi -e '
    my $nl = /\r\n/ ? "\r\n" : "\n";
    s/((?:src|href)="assets\/(?:js|css)\/[\w.-]+\.(?:js|css))(?:\?v=[0-9a-f]*)?"/$1?v=$ENV{V}"/g;
    s/[ \t]*<meta name="version"[^\n]*\n//;
    s/([ \t]*)(<meta charset="utf-8">)\r?\n/$1$2$nl$1<meta name="version" content="$ENV{V}">$ENV{CHECK}$nl/ or die "no charset line in $ARGV";
  ' "$f"
done
printf '%s\n' "$V" > version.txt
echo "version $V"
