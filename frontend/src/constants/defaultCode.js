export const DEFAULT_CODE = {
  javascript: `const fs = require("fs");
const input = fs.readFileSync(0, "utf8").trim().split(/\\s+/);

// Write your solution here.
console.log(input.join(" "));
`,
  python: `import sys

data = sys.stdin.read().strip().split()

# Write your solution here.
print(" ".join(data))
`,
  cpp: `#include <bits/stdc++.h>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    // Write your solution here.
    string token;
    bool first = true;
    while (cin >> token) {
        if (!first) cout << " ";
        cout << token;
        first = false;
    }
    cout << "\\n";
    return 0;
}
`
};
