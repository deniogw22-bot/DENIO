const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf-8');

const splitIndex = code.indexOf('  const ToolButton = ');
if (splitIndex === -1) {
    console.error("Could not find split index");
    process.exit(1);
}

const beforeReturn = code.substring(0, splitIndex);

// Read the new layout 
const newLayout = fs.readFileSync('new_layout.txt', 'utf-8');

fs.writeFileSync('src/App.tsx', beforeReturn + newLayout);
console.log("Replaced successfully!");
