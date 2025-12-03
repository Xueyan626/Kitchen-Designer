let cabinetsAdded = []; // 存储已添加的橱柜信息
const svgWidth = 1200;
const scaleFactor = 1 / 5;
const wallHeightMM = 2500;
const kickboardHeightMM = 150;
const svgHeight = wallHeightMM * scaleFactor;
window.pantryXmm = null;
window.wallGapMM = null;
window.floorGapMM = null;
document.addEventListener("DOMContentLoaded", () => {
    const svgHeight = wallHeightMM * scaleFactor;
    const sidebar = document.getElementById("cabinetList");
    const scrollBox = document.getElementById("cabinetTableContainer");
    const togglePriceBtn = document.getElementById("togglePriceBtn");
    const cabinetList = document.getElementById("cabinetList");
    const closePriceBtn = document.getElementById("closePriceBtn");

    if (togglePriceBtn && cabinetList) {
        togglePriceBtn.addEventListener("click", () => {
        const isVisible = cabinetList.style.display === "block";
        cabinetList.style.display = isVisible ? "none" : "block";
        });
    }

    if (closePriceBtn && cabinetList) {
        closePriceBtn.addEventListener("click", () => {
            cabinetList.style.display = "none";
        });
    }

  
    // 设置侧边栏整体高度
    if (sidebar) {
      sidebar.style.height = `${svgHeight}px`;
    }
  
    // 设置表格滚动区域高度（减去标题、total price 区域）
    if (scrollBox) {
      const buffer = 60; // 预留 header 和 total price 区域高度
      scrollBox.style.height = `${svgHeight - buffer}px`;
    }
  
    updateCabinetListDisplay();

    const offsetInput = document.getElementById("cabinetOffsetInput");
    if (offsetInput) {
        offsetInput.addEventListener("change", updateOffsetForAll);
    }
  });
  


let svg = d3.select("#drawing")
  .append("svg")
  .attr("width", svgWidth)
  .attr("height", svgHeight);

let defs = svg.append("defs");

const typeSelect = document.getElementById("cabinetType");
const subSelect = document.getElementById("subType");
const sizeSelect = document.getElementById("sizeSelect");
const colorPicker = document.getElementById("colorPicker");
const styleSelect = document.getElementById("styleSelect"); 


let wallX = 0;
let floorX = 0;
let totalFloorWidth = 0;
let kickboard;

// ✅ Refresh all cabinets uniformly when styles change
styleSelect.addEventListener("change", function () {
    const newStyle = this.value;
    const baseColor = colorPicker.value;

    svg.selectAll("g.cabinet").each(function () {
        const g = d3.select(this);
        if (g.attr("data-rangehood") === "true") return; // skip Rangehood
        if (g.attr("data-oven") === "true") return; // skip Oven

        const rect = g.select("rect");
        const x = +rect.attr("x");
        const y = +rect.attr("y");
        const width = +rect.attr("width");
        const height = +rect.attr("height");
        const doorCount = +g.attr("data-doors") || 1;

        const isCorner = g.attr("data-corner") === "true";
        const isDrawer = g.attr("data-drawer") === "true";
        const isDrawerDoor = g.attr("data-drawer-door") === "true";

        g.selectAll(".door-part").remove();

        if (isCorner) {
            const isRightCorner = g.attr("data-corner-right") === "true"; // ✅ 读取方向属性
            const halfW = width / 2;
            const doorHeight = height / doorCount;

            g.selectAll(".door-part").remove();

            for (let i = 0; i < doorCount; i++) {
                const yOffset = y + i * doorHeight;
                const doorX = isRightCorner ? x : x + halfW;
                drawDoor(g, doorX, yOffset, halfW, doorHeight, baseColor, currentStyle);
            }
        }else if (isDrawerDoor) {
            const drawerHeight = 150 * scaleFactor;
            const doorHeight = height - drawerHeight;

            drawDoor(g, x, y, width, drawerHeight, baseColor, newStyle);
            drawDoor(g, x, y + drawerHeight, width, doorHeight, baseColor, newStyle);

            g.append("line")
                .attr("x1", x)
                .attr("y1", y + drawerHeight)
                .attr("x2", x + width)
                .attr("y2", y + drawerHeight)
                .attr("stroke", "black");

        } else if (isDrawer) {
            const singleHeight = height / doorCount;
            for (let i = 0; i < doorCount; i++) {
                const yOffset = y + i * singleHeight;
                drawDoor(g, x, yOffset, width, singleHeight, baseColor, newStyle);
            }

        } else {
            const singleWidth = width / doorCount;
            for (let i = 0; i < doorCount; i++) {
                const xOffset = x + i * singleWidth;
                drawDoor(g, xOffset, y, singleWidth, height, baseColor, newStyle);
            }
        }

        g.attr("data-style", newStyle);

        //!!Ensure that the delete button floats to the top level
        g.select(".delete-btn").raise();
    });
    svg.selectAll("g.cabinet").each(function () {
      const g = d3.select(this);
      const label = g.attr("data-label");
      const style = g.attr("data-style");
      const color = colorPicker.value;

      const record = cabinetsAdded.find(c => c.label === label);
      if (record) {
        record.style = style;
        record.color = color;
      }
    });
      
});

// ✅ Uniformly refreshes colors when color selection changes
colorPicker.addEventListener("change", function () {
    const newColor = this.value;
    const currentStyle = styleSelect.value;

    svg.selectAll("g.cabinet").each(function () {
        const g = d3.select(this);
        const isRangehood = g.attr("data-rangehood") === "true";
        const isOven = g.attr("data-oven") === "true";

        if (isRangehood) {
            // ✅ 更新 rangehood 的左右边框颜色
            g.selectAll("rect").each(function () {
                const rect = d3.select(this);
                const x = +rect.attr("x");
                const width = +rect.attr("width");

                const isLeftBorder = width < 10 && x === +g.select("rect").attr("x");
                const isRightBorder = width < 10 && x > +g.select("rect").attr("x");

                if (isLeftBorder || isRightBorder) {
                    rect.attr("fill", newColor);
                }
            });

            return; // 不继续往下执行
        }

        if (isOven) {
            const rect = g.select("rect");
            rect.attr("fill", newColor);
            return;
        }

        const rect = g.select("rect");
        const x = +rect.attr("x");
        const y = +rect.attr("y");
        const width = +rect.attr("width");
        const height = +rect.attr("height");
        const doorCount = +g.attr("data-doors") || 1;

        const isCorner = g.attr("data-corner") === "true";
        const isDrawer = g.attr("data-drawer") === "true";
        const isDrawerDoor = g.attr("data-drawer-door") === "true";

        g.selectAll(".door-part").remove();

        if (isCorner) {
            const isRightCorner = g.attr("data-corner-right") === "true";
            const halfW = width / 2;
            const doorHeight = height / doorCount;

            for (let i = 0; i < doorCount; i++) {
                const yOffset = y + i * doorHeight;
                const doorX = isRightCorner ? x : x + halfW;

                drawDoor(g, doorX, yOffset, halfW, doorHeight, newColor, currentStyle);
            }

        } else if (isDrawerDoor) {
            const drawerHeight = 150 * scaleFactor;
            const doorHeight = height - drawerHeight;

            drawDoor(g, x, y, width, drawerHeight, newColor, currentStyle);
            drawDoor(g, x, y + drawerHeight, width, doorHeight, newColor, currentStyle);

            g.append("line")
                .attr("x1", x)
                .attr("y1", y + drawerHeight)
                .attr("x2", x + width)
                .attr("y2", y + drawerHeight)
                .attr("stroke", "black");

        } else if (isDrawer) {
            const singleHeight = height / doorCount;
            for (let i = 0; i < doorCount; i++) {
                const yOffset = y + i * singleHeight;
                drawDoor(g, x, yOffset, width, singleHeight, newColor, currentStyle);
            }

        } else {
            const singleWidth = width / doorCount;
            for (let i = 0; i < doorCount; i++) {
                const xOffset = x + i * singleWidth;
                drawDoor(g, xOffset, y, singleWidth, height, newColor, currentStyle);
            }
        }

        // ✅ 保证删除按钮浮在最上层
        g.select(".delete-btn").raise();
    });

    svg.selectAll("g.cabinet").each(function () {
      const g = d3.select(this);
      const label = g.attr("data-label");
      const style = g.attr("data-style");
      const color = colorPicker.value;

      const record = cabinetsAdded.find(c => c.label === label);
      if (record) {
        record.style = style;
        record.color = color;
      }
    });
      
});

//清空画布并重置厨房布局到初始状态。
function resetKitchen() {
    svg.selectAll("*:not(defs)").remove();
    wallX = 0;
    floorX = 0;
    totalFloorWidth = 0;
    kickboard = null;

    cabinetsAdded = [];              // ✅ 清空数据
    updateCabinetListDisplay();      // ✅ 更新价格表
}

typeSelect.addEventListener("change", function () {
    const type = this.value;
    subSelect.innerHTML = `<option value="">-- Select --</option>`;
    sizeSelect.innerHTML = `<option value="">-- Select subtype first --</option>`;
    sizeSelect.disabled = true;
    const styleSelect = document.getElementById("styleSelect");
    styleSelect.disabled = true;

    if (cabinetData[type]) {
        subSelect.disabled = false;
        Object.keys(cabinetData[type]).forEach(sub => {
            const option = document.createElement("option");
            option.value = sub;
            option.textContent = sub;
            subSelect.appendChild(option);
        });
    } else {
        subSelect.disabled = true;
    }
});

subSelect.addEventListener("change", function () {
    const type = typeSelect.value;
    const sub = this.value;
    const styleSelect = document.getElementById("styleSelect");
    sizeSelect.innerHTML = `<option value="">-- Select --</option>`;
    sizeSelect.disabled = true;
    styleSelect.disabled = true;

    if (cabinetData[type] && cabinetData[type][sub]) {
        const remainingWidth = svgWidth - (type === "wall" ? wallX : floorX);
        const isAtLeft = (type === "wall" ? wallX : floorX) === 0;

        const isWallCorner = type === "wall" && sub.toLowerCase().includes("corner");
        if (isWallCorner) {
            const pantryRects = Array.from(document.querySelectorAll("g.cabinet"))
                .filter(g => g.querySelector("text")?.textContent?.toLowerCase().includes("pantry"))
                .map(g => g.querySelector("rect"));

            pantryRects.forEach(pantryRect => {
                const pantryX = parseFloat(pantryRect.getAttribute("x"));
                const pantryW = parseFloat(pantryRect.getAttribute("width"));

                // ✅ 判断 pantry 是否靠左或右边，并阻止 corner 柜体添加

                const cabinetPreviewWidthMM = cabinetData[type][sub]?.[0]?.W || 0;
                const cabinetPreviewWidth = cabinetPreviewWidthMM * scaleFactor;

                const willTouchLeft = wallX <= 0.5;
                const willTouchRight = wallX + cabinetPreviewWidth >= svgWidth - 0.5;

                if ((isPantryBlockingCanvasEdge('left') && willTouchLeft) ||
                    (isPantryBlockingCanvasEdge('right') && willTouchRight)) {
                    showModal("❌ Cannot place wall corner cabinet: Pantry already occupies that canvas edge.");
                    sizeSelect.disabled = true;
                    sizeSelect.innerHTML = `<option value="">-- Invalid --</option>`;
                    return;
                }

            });
        }

        cabinetData[type][sub].forEach((item, i) => {
            const option = document.createElement("option");
            const label = item.label;
            const width = item.W;
    
            const isCorner = sub.toLowerCase().includes("corner");
            let allowCorner = true;
    
            if (isCorner) {
                allowCorner = true; 
            }
    
            if (!isCorner || allowCorner) {
                option.value = i;
                option.textContent = label;
                sizeSelect.appendChild(option);
            }
        });

        sizeSelect.disabled = false;

        // 禁用样式选择框（panel/oven），其余启用
        if (sub === "End Panels" || sub === "Oven") {
            styleSelect.disabled = true;
            styleSelect.value = "slab";
        } else {
            styleSelect.disabled = false;
        }
    }
});

function isPantryBlockingCanvasEdge(side = 'right') {
    const pantryRects = Array.from(document.querySelectorAll("g.cabinet"))
        .filter(g => g.querySelector("text")?.textContent?.toLowerCase().includes("pantry"))
        .map(g => g.querySelector("rect"));

    return pantryRects.some(pantryRect => {
        const x = parseFloat(pantryRect.getAttribute("x"));
        const w = parseFloat(pantryRect.getAttribute("width"));
        const right = x + w;

        if (side === 'right') return Math.abs(right - svgWidth) < 1;
        if (side === 'left') return x <= 1;
        return false;
    });
}

//	根据当前选择生成一个新橱柜。
async function generateCabinet(forceX = null) {
    const type = typeSelect.value;
    const sub = subSelect.value;
    const index = sizeSelect.value;
    const style = document.getElementById("styleSelect").value;
    const baseColor = colorPicker.value;

    if (!type || !sub || index === "") {
        showModal("⚠️ Please complete all selections before adding a cabinet.");
        return;
    }

    const item = cabinetData[type][sub][index];
    const doorCount = item.number;
    const depth = item.D || 0;

    const isDrawer = sub.toLowerCase().includes("drawer");
    const isCorner = sub.toLowerCase().includes("corner") || item.label.toLowerCase().includes("corner pantry");
    const isDrawerDoor = sub.toLowerCase().includes("drawers & doors");
    const isPanel = sub === "End Panels";
    const isOven = sub === "Oven";
    // const isRangehood = item.type === "Rangehood";
    const isRangehood = item.type === "Rangehood" || item.type === "Rangehood-Open";
    const isRangehoodOpen = item.type === "Rangehood-Open";
    const isWindow = item.type === "Window";


    let cabinetWidthMM = item.W;
    let cabinetHeightMM = item.H;

    if (isCorner) {
        const cabinetWidth = cabinetWidthMM * scaleFactor;
        const position = await promptCornerPosition();

        if (!position) return;

        const isRightCorner = (position === "right");
        window.currentCornerIsRight = isRightCorner;
        
        if (position === "right") {
            const rightSpace = svgWidth - (type === "floor" ? floorX : wallX);
            if (rightSpace < cabinetWidth) {
                showModal("No enough space on the right side to place the corner cabinet.");
                return;
            }
            if (type === "floor") floorX = svgWidth - cabinetWidth;
            else wallX = svgWidth - cabinetWidth;
        } else {
            const leftSpace = type === "floor" ? floorX : wallX;
            if (leftSpace > 0) {
                showModal("No enough space on the left side to place the corner cabinet.");
                return;
            }
            if (type === "floor") floorX = 0;
            else wallX = 0;
            }

        if (type === "wall") {
            const willTouchLeft = wallX <= 0.5;
            const willTouchRight = wallX + cabinetWidth >= svgWidth - 0.5;

            if ((isPantryBlockingCanvasEdge("left") && willTouchLeft) ||
                (isPantryBlockingCanvasEdge("right") && willTouchRight)) {
                showModal("❌ Cannot place wall corner cabinet: Pantry already occupies that canvas edge.");
                return;
            }
        }
    }

    if (isRangehood) {
        cabinetWidthMM = item.W;   // ✅ 改为读取 item 中的实际尺寸
        cabinetHeightMM = item.H;
    }
    
    
    const width = cabinetWidthMM * scaleFactor;
    const height = cabinetHeightMM * scaleFactor;
    const singleWidth = width / doorCount;

    const benchtopThicknessMM = parseInt(document.getElementById("benchtopThickness").value) || 20;

    // 如果是替换操作，使用指定的位置
    let startX, startY;
    if (window.replacementX !== undefined) {
        startX = window.replacementX;
        window.replacementX = undefined; // 清除替换位置
        if (type === 'wall') {
            wallX = startX;
        } else {
            floorX = startX;
        }
    } else {
        const offsetMM = parseInt(document.getElementById("cabinetOffsetInput").value) || 0;
        const offset = offsetMM * scaleFactor;
        if ((type === 'wall' && wallX === 0 && offset >= svgWidth - 100) ||
            (type === 'floor' && floorX === 0 && offset >= svgWidth - 100)) {
            showModal(`Offset too large. Not enough canvas space to add cabinet.`);
            return;
        }

        if (type === 'wall') {
            if (wallX === 0) {
                startX = wallX + offset;
                wallX += offset; // 确保 wallX 向右推进
            } else {
                startX = wallX;
            }
        } else if (type === 'floor') {
            if (floorX === 0) {
                startX = floorX + offset;
                floorX += offset; // 确保 floorX 向右推进
            } else {
                startX = floorX;
            }
        }

        const maxCanvasWidth = svgWidth;
        if ((type === "wall" && wallX + width > maxCanvasWidth) ||
            (type === "floor" && floorX + width > maxCanvasWidth)) {
            showModal("No free space to place cabinet.");
            return;
        }

    }
    
    startY = (type === 'wall' || isRangehood) 
        ? 0 
        : svgHeight - (cabinetHeightMM + (isPanel ? 0 : kickboardHeightMM)) * scaleFactor;

    // ✅ 仅当横向 + 垂直都重叠时，右移 cabinet 以避免重叠
    svg.selectAll("g.cabinet").each(function () {
        const g = d3.select(this);
        if (window.skipOverlapCheck) return;
        // ✅ 不再跳过 Rangehood，确保所有 cabinet 的主框都检测
        const existingRect = g.select("rect");
        if (!existingRect.node()) return; // 如果没有主框，跳过
    
        const existingX = +existingRect.attr("x");
        const existingY = +existingRect.attr("y");
        const existingWidth = +existingRect.attr("width");
        const existingHeight = +existingRect.attr("height");
    
        const overlapsHorizontally =
            startX < existingX + existingWidth &&
            startX + width > existingX;
    
        const overlapsVertically =
            startY < existingY + existingHeight &&
            startY + height > existingY;
        
        // ✅ 替换时不执行跳位
        if (forceX === null && overlapsHorizontally && overlapsVertically) {
            startX = existingX + existingWidth;
        }
    });


    const cabinetGroup = svg.append("g")
    .attr("class", "cabinet")
    .attr("data-style", style)
    .attr("data-doors", doorCount)
    .attr("data-corner", isCorner)
    .attr("data-drawer", isDrawer)
    .attr("data-drawer-door", isDrawerDoor)
    .attr("data-rangehood", isRangehood)
    .attr("data-oven", isOven)
    .attr("data-label", item.label)
    .attr("data-position", isRangehood ? "rangehood" : (type === "wall" ? "wall" : "floor")); 


    // 悬浮显示 label
    // 悬浮卡片提示 Label
    cabinetGroup
    .on("mouseenter", function (event) {
    const label = d3.select(this).attr("data-label");
    const [mouseX, mouseY] = d3.pointer(event);

    svg.append("foreignObject")
        .attr("id", "hoverCard")
        .attr("x", mouseX + 10)
        .attr("y", mouseY - 10)
        .attr("width", 220)
        .attr("height", 60)
        .html(`
        <div xmlns="http://www.w3.org/1999/xhtml"
            style="font-family: Arial; font-size: 13px;
                    background: white; border-radius: 6px;
                    box-shadow: 0px 2px 6px rgba(0,0,0,0.2);
                    padding: 8px 12px; pointer-events: none;
                    color: #333;">
            ${label}
        </div>
        `);
    })
    .on("mousemove", function (event) {
    const [mouseX, mouseY] = d3.pointer(event);
    d3.select("#hoverCard")
        .attr("x", mouseX + 10)
        .attr("y", mouseY - 10);
    })
    .on("mouseleave", function () {
    d3.select("#hoverCard").remove();
    });



    if (isPanel) {
        cabinetGroup.append("rect")
            .attr("x", startX)
            .attr("y", startY)
            .attr("width", width)
            .attr("height", height)
            .attr("fill", baseColor)
            .attr("stroke", "black")
            .attr("stroke-width", 1);
    } else if (isOven) {
        cabinetGroup.append("rect")
            .attr("x", startX)
            .attr("y", startY)
            .attr("width", width)
            .attr("height", height)
            .attr("fill", baseColor)
            .attr("stroke", "black")
            .attr("stroke-width", 1);

            const innerFrameWidth1 = width * 0.1;  
            const innerFrameHeight1 = height * 0.1;  
            cabinetGroup.append("rect")
                .attr("x", startX + innerFrameWidth1)
                .attr("y", startY + innerFrameHeight1)
                .attr("width", width - 2 * innerFrameWidth1)
                .attr("height", height - 2 * innerFrameHeight1)
                .attr("fill", "none")
                .attr("stroke", "black")
                .attr("stroke-width", 2);

            const innerFrameWidth2 = width * 0.15;  
            const innerFrameHeight2 = height * 0.15;  
            cabinetGroup.append("rect")
                .attr("x", startX + innerFrameWidth2)
                .attr("y", startY + innerFrameHeight2)
                .attr("width", width - 2 * innerFrameWidth2)
                .attr("height", height - 2 * innerFrameHeight2)
                .attr("fill", "none")
                .attr("stroke", "black")
                .attr("stroke-width", 2);
        
            cabinetGroup.append("text")
                .attr("x", startX + width / 2)
                .attr("y", startY + height / 2)
                .attr("font-size", "16px")
                .attr("fill", "black")
                .attr("text-anchor", "middle")  
                .attr("dominant-baseline", "middle") 
                .text("Oven");

    } else if (isRangehood) {
        // const cabinetWidthMM = 600;
        // const cabinetWidth = cabinetWidthMM * scaleFactor;
        // const cabinetHeight = 600 * scaleFactor;
        const cabinetWidth = cabinetWidthMM * scaleFactor;
        const cabinetHeight = cabinetHeightMM * scaleFactor;

        const cabinetLeft = startX;
        const cabinetTop = startY;
        // const frameWidth = cabinetWidth * 0.05;
        const frameWidth = 5; // ✅ 固定左右边框宽度，不随 cabinet 宽度变化
        const borderColor = baseColor; 

        const totalHoodHeightMM = 500;
        const hoodRectRatio = 0.55;
        const hoodTrapezoidRatio = 0.40;
        const hoodBaseRatio = 0.05;

        const hoodRectHeightMM = totalHoodHeightMM * hoodRectRatio;
        const hoodTrapezoidHeightMM = totalHoodHeightMM * hoodTrapezoidRatio;
        const hoodBaseHeightMM = totalHoodHeightMM * hoodBaseRatio;

        const hoodRectHeight = hoodRectHeightMM * scaleFactor;
        const hoodTrapezoidHeight = hoodTrapezoidHeightMM * scaleFactor;
        const hoodBaseHeight = hoodBaseHeightMM * scaleFactor;

        const hoodTopY = cabinetTop;
        const hoodRectWidth = cabinetWidth * 0.3;
        const hoodRectX = cabinetLeft + (cabinetWidth - hoodRectWidth) / 2;


        // 🛑 添加主框用于碰撞检测
         cabinetGroup.append("rect")
        .attr("x", cabinetLeft)
        .attr("y", cabinetTop)
        .attr("width", cabinetWidth)
        .attr("height", cabinetHeight)
        .attr("fill", "none")
        .attr("stroke", "none");

        // 顶部竖烟管矩形
        cabinetGroup.append("rect")
            .attr("x", hoodRectX)
            .attr("y", hoodTopY)
            .attr("width", hoodRectWidth)
            .attr("height", hoodRectHeight)
            .attr("fill", "black");

        // 中间梯形
        const trapezoidTopY = hoodTopY + hoodRectHeight;
        const trapezoidBottomY = trapezoidTopY + hoodTrapezoidHeight;
        const trapezoidInset = (cabinetWidth - hoodRectWidth) / 2;
        const trapezoidPoints = [
            [cabinetLeft + trapezoidInset, trapezoidTopY],
            [cabinetLeft + cabinetWidth - trapezoidInset, trapezoidTopY],
            [cabinetLeft + cabinetWidth, trapezoidBottomY],
            [cabinetLeft, trapezoidBottomY]
        ];

        cabinetGroup.append("polygon")
            .attr("points", trapezoidPoints.map(p => p.join(",")).join(" "))
            .attr("fill", "black");

        // 底部矩形出风口
        cabinetGroup.append("rect")
            .attr("x", cabinetLeft)
            .attr("y", trapezoidBottomY)
            .attr("width", cabinetWidth)
            .attr("height", hoodBaseHeight)
            .attr("fill", "black");


        if (!isRangehoodOpen) {
            cabinetGroup.append("rect")
                .attr("x", cabinetLeft)
                .attr("y", cabinetTop)
                .attr("width", frameWidth)
                .attr("height", cabinetHeight)
                .attr("fill", borderColor);
        
            cabinetGroup.append("rect")
                .attr("x", cabinetLeft + cabinetWidth - frameWidth)
                .attr("y", cabinetTop)
                .attr("width", frameWidth)
                .attr("height", cabinetHeight)
                .attr("fill", borderColor);
        }
        

        // 名称文字
        cabinetGroup.append("text")
            // .attr("x", cabinetLeft + cabinetWidth / 2)
            // .attr("y", cabinetTop - 5)
            // .attr("font-size", "14px")
            // .attr("fill", "black")
            // .attr("text-anchor", "middle")
            // .text("Rangehood");
            .text("Rangehood")
            .attr("visibility", "hidden"); 
    } 


    else {
        cabinetGroup.append("rect")
            .attr("x", startX)
            .attr("y", startY)
            .attr("width", width)
            .attr("height", height)
            .attr("fill", "none")
            .attr("stroke", "black")
            .attr("stroke-width", 3);

        if (isCorner) {
            const halfW = width / 2;
            const doorHeight = height / doorCount;
            const isRightCorner = window.currentCornerIsRight === true;
            delete window.currentCornerIsRight;

            cabinetGroup.attr("data-corner-right", isRightCorner ? "true" : "false");

            if (isRightCorner) {
                for (let i = 0; i < doorCount; i++) {
                    const y = startY + i * doorHeight;
                    drawDoor(cabinetGroup, startX, y, halfW, doorHeight, baseColor, style);
                }
                cabinetGroup.append("rect")
                    .attr("x", startX + halfW)
                    .attr("y", startY)
                    .attr("width", halfW)
                    .attr("height", height)
                    .attr("fill", "#f3f2f2")
                    .attr("stroke", "black");
                cabinetGroup.append("line")
                    .attr("x1", startX + width)
                    .attr("y1", startY)
                    .attr("x2", startX + halfW)
                    .attr("y2", startY + height)
                    .attr("stroke", "black");
                cabinetGroup.append("line")
                    .attr("x1", startX + halfW)
                    .attr("y1", startY)
                    .attr("x2", startX + width)
                    .attr("y2", startY + height)
                    .attr("stroke", "black");
                
            } else {
                cabinetGroup.append("rect")
                    .attr("x", startX)
                    .attr("y", startY)
                    .attr("width", halfW)
                    .attr("height", height)
                    .attr("fill", "#f3f2f2")
                    .attr("stroke", "black");

                cabinetGroup.append("line")
                    .attr("x1", startX)
                    .attr("y1", startY)
                    .attr("x2", startX + halfW)
                    .attr("y2", startY + height)
                    .attr("stroke", "black");

                cabinetGroup.append("line")
                    .attr("x1", startX + halfW)
                    .attr("y1", startY)
                    .attr("x2", startX)
                    .attr("y2", startY + height)
                    .attr("stroke", "black");
                for (let i = 0; i < doorCount; i++) {
                    const y = startY + i * doorHeight;
                    drawDoor(cabinetGroup, startX + halfW, y, halfW, doorHeight, baseColor, style);
                }
            }
        } else if (isDrawerDoor) {
            const drawerHeight = 150 * scaleFactor;
            const doorHeight = height - drawerHeight;

            const partY = [startY, startY + drawerHeight];
            const partHeights = [drawerHeight, doorHeight];

            partY.forEach((y, i) => {
                drawDoor(cabinetGroup, startX, y, width, partHeights[i], baseColor, style);
            });

            cabinetGroup.append("line")
                .attr("x1", startX)
                .attr("y1", startY + drawerHeight)
                .attr("x2", startX + width)
                .attr("y2", startY + drawerHeight)
                .attr("stroke", "black");
        } else if (isDrawer) {
            const singleHeight = height / doorCount;
            for (let i = 0; i < doorCount; i++) {
                const yOffset = startY + i * singleHeight;
                drawDoor(cabinetGroup, startX, yOffset, width, singleHeight, baseColor, style);
            }
        } else if (!isPanel) {
            for (let i = 0; i < doorCount; i++) {
                const xOffset = startX + i * singleWidth;
                drawDoor(cabinetGroup, xOffset, startY, singleWidth, height, baseColor, style);
            }
        }
        
        // ✅ 添加文本 label，供 pantry 判断使用
        cabinetGroup.append("text")
        .attr("x", startX + width / 2)
        .attr("y", startY + height / 2)
        .attr("font-size", "14px")
        .attr("fill", "black")
        .attr("text-anchor", "middle")
        .attr("visibility", "hidden")  // ✅ 隐藏但仍可用
        .text(item.label);  // 例如 "2 door pantry, 900W x 2050H x 580D"


    }

    // Three Delete Choice
    cabinetGroup.append("text")
        .attr("x", startX + width - 10)
        .attr("y", startY + 15)
        .attr("font-size", "16px")
        .attr("fill", "red")
        .attr("class", "delete-btn")
        .text("✖")
        .on("click", function (event) {
            event.stopPropagation();
            //Move Left After Delete
            document.getElementById("deleteOptionsModal").style.display = "block";
            const currentCabinetGroup = cabinetGroup;
            document.getElementById("moveLeftBtn").onclick = function () {
                hideDeleteModal();
                const rect = currentCabinetGroup.select("rect").node();
                removeCabinetGroup(currentCabinetGroup);
                updateKickboard();
                moveLeftAfterDelete(rect); 
                updateDeleteBtns();
                
            };
            //Replace After Delete
            document.getElementById("replaceBtn").onclick = function () {
                const rect = currentCabinetGroup.select("rect").node();
                replaceAfterDelete(rect);//Calling replaceAfterDelete() function
                hideDeleteModal();
            };
            //Add On The Right
            document.getElementById("addRightBtn").onclick = function () {
                const rect = currentCabinetGroup.select("rect").node();
                addOnTheRight(rect);//Calling addOnTheRight() function
                // TODO: add new cabinet to the right
                hideDeleteModal();
            };
        });

    if (type === "wall") {
        wallX += width;
    } else {
        updateKickboard();
        floorX += width;
        totalFloorWidth = floorX;
        if (!isPanel) {
            drawKickboard(cabinetGroup, startX, width);
        }
        /** if (sub !== "Pantries") {
            const benchtopY = startY - benchtopHeight
            cabinetGroup.append("rect")
                .attr("class", "benchtop")
                .attr("x", startX - overhang)
                .attr("y", benchtopY)
                .attr("width", width + 2 * overhang)
                .attr("height", benchtopHeight)
                .attr("fill", "black");
        }**/
    }

    // ✅ 如果新添加的是 pantry，记录上下空隙
    // ✅ Pantry 初始空隙记录（统一为 mm 单位）
    if (item.label.toLowerCase().includes("pantry")) {
        const pantryXmm = startX / scaleFactor;

        const wallRects = Array.from(document.querySelectorAll("g.cabinet rect"))
            .filter(r => parseFloat(r.getAttribute("y")) < svgHeight / 2);

        const floorRects = Array.from(document.querySelectorAll("g.cabinet rect"))
            .filter(r => parseFloat(r.getAttribute("y")) > svgHeight / 2);

        const maxWallEndMM = Math.max(0, ...wallRects.map(r => {
            const x = parseFloat(r.getAttribute("x")) / scaleFactor;
            const w = parseFloat(r.getAttribute("width")) / scaleFactor;
            return (x + w <= pantryXmm) ? x + w : 0;
        }));

        const maxFloorEndMM = Math.max(0, ...floorRects.map(r => {
            const x = parseFloat(r.getAttribute("x")) / scaleFactor;
            const w = parseFloat(r.getAttribute("width")) / scaleFactor;
            return (x + w <= pantryXmm) ? x + w : 0;
        }));

        const wallGapMM = pantryXmm - maxWallEndMM;
        const floorGapMM = pantryXmm - maxFloorEndMM;

        console.log("✅ Pantry intial position recording (mm):");
        console.log("The distance of left wall gap =", wallGapMM.toFixed(1), "mm");
        console.log("The distance of left floor gap =", floorGapMM.toFixed(1), "mm");

        // 可选：存成全局变量备用
        window.initialWallGapMM = wallGapMM;
        window.initialFloorGapMM = floorGapMM;
    }

    cabinetsAdded.push({
    type: type.toUpperCase(),
    subType: sub,
    label: item.label,
    priceKey: generatePriceKey(type, item),
    style: style,
    color: baseColor
    });
    generateUnifiedBenchtop();
    updateCabinetListDisplay();  // 每次添加后立刻刷新清单



}

//弹窗close
window.addEventListener("DOMContentLoaded", () => {
    const closeBtn = document.getElementById("closeDeleteModal");
    if (closeBtn) {
        closeBtn.addEventListener("click", hideDeleteModal);
    }
});

//在指定位置为橱柜绘制踢脚板（kickboard）。
// function drawKickboard(parentGroup, x, width) {
//     const y = svgHeight - kickboardHeightMM * scaleFactor;

//     parentGroup.append("rect")
//         .attr("class", "kickboard")
//         .attr("x", x)
//         .attr("y", y)
//         .attr("width", width)
//         .attr("height", kickboardHeightMM * scaleFactor)
//         .attr("fill", "#444");
// }

function drawKickboard(parentGroup, x, width) {
    // 若不是 floor cabinet，直接返回
    if (parentGroup.attr("data-position") !== "floor") return;

    const y = svgHeight - kickboardHeightMM * scaleFactor;
    parentGroup.append("rect")
        .attr("class", "kickboard")
        .attr("x", x)
        .attr("y", y)
        .attr("width", width)
        .attr("height", kickboardHeightMM * scaleFactor)
        .attr("fill", "#444");
}


//根据基础颜色在 SVG 中创建渐变填充效果。
function createDynamicGradient(defs, baseColor) {
    const id = `grad-${Math.random().toString(36).substring(2, 9)}`;
    const darker = d3.color(baseColor).darker(1.2).formatHex();

    const gradient = defs.append("linearGradient")
        .attr("id", id)
        .attr("x1", "0%").attr("y1", "0%")
        .attr("x2", "0%").attr("y2", "100%");

    gradient.append("stop").attr("offset", "0%").attr("stop-color", darker);
    gradient.append("stop").attr("offset", "100%").attr("stop-color", baseColor);

    return `url(#${id})`;
}

//	在指定位置和尺寸绘制门，支持不同风格。
function drawDoor(group, x, y, width, height, color, style) {
    switch(style) {
        case "slab":
            drawSlabDoor(group, x, y, width, height, color);
            break;
        case "shaker":
            drawShakerDoor(group, x, y, width, height, color);
            break;
        case "raised":
            drawRaisedPanelDoor(group, x, y, width, height, color);
            break;
        case "camden":
            drawCamdenDoor(group, x, y, width, height, color);
            break;
        case "heritage":
            drawHeritageDoor(group, x, y, width, height, color);
            break;
        case "recessed":
            drawRecessedDoor(group, x, y, width, height, color);
            break;
    }
}

//	绘制 slab（平板式）门。
function drawSlabDoor(group, x, y, width, height, color) {
    const gradient = createDynamicGradient(defs, color);
    group.append("rect")
        .attr("x", x)
        .attr("y", y)
        .attr("width", width)
        .attr("height", height)
        .attr("fill", gradient)
        .attr("stroke", "none");

    if (x > 0) {
        group.append("line")
            .attr("x1", x)
            .attr("y1", y)
            .attr("x2", x)
            .attr("y2", y + height)
            .attr("stroke", "#000")
            .attr("stroke-width", 2);
    }
}

//绘制 shaker（框架+面板）门。
function drawShakerDoor(group, x, y, width, height, color) {
    const frame = Math.max(8, Math.min(width, height) * 0.15);
    const gradient = createDynamicGradient(defs, color);
    group.append("rect")
        .attr("x", x)
        .attr("y", y)
        .attr("width", width)
        .attr("height", height)
        .attr("fill", "#eee")
        .attr("stroke", "#333")
        .attr("stroke-width", 2);

    group.append("rect")
        .attr("x", x + frame)
        .attr("y", y + frame)
        .attr("width", width - 2 * frame)
        .attr("height", height - 2 * frame)
        .attr("fill", gradient)
        .attr("stroke", "#333")
        .attr("stroke-width", 1);
}

//绘制 recessed（内凹式）门。
function drawRecessedDoor(group, x, y, width, height, color) {
    const frame = Math.max(8, Math.min(width, height) * 0.15);
    const gradient = createDynamicGradient(defs, color);
    
    group.append("rect")
        .attr("x", x)
        .attr("y", y)
        .attr("width", width)
        .attr("height", height)
        .attr("fill", "#eee")
        .attr("stroke", "#333")
        .attr("stroke-width", 2);

    const insetX = x + frame;
    const insetY = y + frame;
    const insetWidth = width - 2 * frame;
    const insetHeight = height - 2 * frame;

    group.append("rect")
        .attr("x", insetX)
        .attr("y", insetY)
        .attr("width", insetWidth)
        .attr("height", insetHeight)
        .attr("fill", gradient)
        .attr("stroke", "#222")
        .attr("stroke-width", 0.8);

    const lines = [
        [x, y, insetX, insetY],
        [x + width, y, insetX + insetWidth, insetY],
        [x, y + height, insetX, insetY + insetHeight],
        [x + width, y + height, insetX + insetWidth, insetY + insetHeight]
    ];

    lines.forEach(([x1, y1, x2, y2]) => {
        group.append("line")
            .attr("x1", x1)
            .attr("y1", y1)
            .attr("x2", x2)
            .attr("y2", y2)
            .attr("stroke", "#000")
            .attr("stroke-width", 1.5);
    });
}

//	绘制 raised panel（凸起面板）门。
function drawRaisedPanelDoor(group, x, y, width, height, color) {
    const frameThickness = Math.max(8, Math.min(width, height) * 0.15);
    const outerColor = color;
    const innerColor1 = d3.color(outerColor).brighter(0.2).formatHex();
    const innerColor2 = d3.color(innerColor1).brighter(0.2).formatHex();
    const gradient = createDynamicGradient(defs, color);

    group.append("rect")
        .attr("x", x)
        .attr("y", y)
        .attr("width", width)
        .attr("height", height)
        .attr("fill", outerColor)
        .attr("stroke", "#333")
        .attr("stroke-width", 2);

    const insetX = x + frameThickness;
    const insetY = y + frameThickness;
    const insetWidth = width - 2 * frameThickness;
    const insetHeight = height - 2 * frameThickness;

    const numPanels = 2;
    let panelX = insetX;
    let panelY = insetY;
    let panelWidth = insetWidth;
    let panelHeight = insetHeight;
    const panelSpacing = 4;

    const colors = [innerColor1, innerColor2];

    for (let i = 0; i < numPanels; i++) {
        group.append("rect")
            .attr("x", panelX)
            .attr("y", panelY)
            .attr("width", panelWidth)
            .attr("height", panelHeight)
            .attr("fill", gradient)
            .attr("stroke", "#222")
            .attr("stroke-width", 1);

        panelX += panelSpacing;
        panelY += panelSpacing;
        panelWidth -= 2 * panelSpacing;
        panelHeight -= 2 * panelSpacing;
    }

    const lines = [
        [x, y, insetX, insetY],
        [x + width, y, insetX + insetWidth, insetY],
        [x, y + height, insetX, insetY + insetHeight],
        [x + width, y + height, insetX + insetWidth, insetY + insetHeight]
    ];

    lines.forEach(([x1, y1, x2, y2]) => {
        group.append("line")
            .attr("x1", x1)
            .attr("y1", y1)
            .attr("x2", x2)
            .attr("y2", y2)
            .attr("stroke", "#000")
            .attr("stroke-width", 1.5);
    });
}

//绘制 camden（卡姆登风格）门。
function drawCamdenDoor(group, x, y, width, height, color) {
    // Door inner frame
    const innerWidth = width * 0.8;
    const innerHeight = height * 0.9;
    const innerX = x + (width - innerWidth) / 2;
    const innerY = y + (height - innerHeight) / 2;
    const gradient = createDynamicGradient(defs, color);

    // Main door panel
    group.append("rect")
        .attr("x", x)
        .attr("y", y)
        .attr("width", width)
        .attr("height", height)
        .attr("fill", color)
        .attr("stroke", "#333")
        .attr("stroke-width", 1);

    // Inner panel
    group.append("rect")
        .attr("x", innerX)
        .attr("y", innerY)
        .attr("width", innerWidth)
        .attr("height", innerHeight)
        .attr("fill", gradient)
        .attr("stroke", "#333")
        .attr("stroke-width", 1);

    // Vertical lines
    const numLines = 5;
    const lineSpacing = innerWidth / (numLines + 1);
    
    for (let i = 1; i <= numLines; i++) {
        const lineX = innerX + i * lineSpacing;
        group.append("line")
            .attr("x1", lineX)
            .attr("y1", innerY)
            .attr("x2", lineX)
            .attr("y2", innerY + innerHeight)
            .attr("stroke", "#333")
            .attr("stroke-width", 1);
    }
}

//绘制 heritage（传统风格）门。
function drawHeritageDoor(group, x, y, width, height, color) {
    const gradient = createDynamicGradient(defs, color);

    group.append("rect")
        .attr("x", x)
        .attr("y", y)
        .attr("width", width)
        .attr("height", height)
        .attr("fill", gradient)
        .attr("stroke", "black");

    group.append("rect")
        .attr("x", x + width * 0.06)
        .attr("y", y + height * 0.06)
        .attr("width", width * 0.88)
        .attr("height", height * 0.88)
        .attr("fill", "none")
        .attr("stroke", "black")
        .attr("stroke-width", 1.5);

    group.append("rect")
        .attr("x", x + width * 0.11)
        .attr("y", y + height * 0.11)
        .attr("width", width * 0.78)
        .attr("height", height * 0.78)
        .attr("fill", "none")
        .attr("stroke", "black")
        .attr("stroke-width", 1);
}

// Show or Hide the Delete Icons
document.getElementById("showDeleteBtns").addEventListener("click", function() {
    const deleteBtns = document.querySelectorAll(".delete-btn");
    deleteBtns.forEach(btn => {
        btn.style.display = "block";
    });
});

//点击隐藏所有橱柜的删除按钮。
document.getElementById("hideDeleteBtns").addEventListener("click", function() {
    const deleteBtns = document.querySelectorAll(".delete-btn");
    deleteBtns.forEach(btn => {
        btn.style.display = "none";
    });
});

// Hide the deleting option Pop-up
function hideDeleteModal() {
    document.getElementById("deleteOptionsModal").style.display = "none";
    document.getElementById("closeDeleteModal").addEventListener("click", hideDeleteModal);

}

//根据标签从橱柜数据列表中删除对应橱柜数据。
function removeCabinetDataByLabel(label) {
    const index = cabinetsAdded.findIndex(cab => cab.label === label);
    if (index !== -1) {
        cabinetsAdded.splice(index, 1);  // 精准移除该 label 的一条记录
    }
}

//Delete Cabinet
function removeCabinetGroup(group) {
    
    group.remove();
    floorX = 0;
    svg.select("#kickboard").remove();
    svg.selectAll("g.cabinet").nodes().forEach(n => {
        const g = d3.select(n);
        if (+g.select("rect").attr("y") > svgHeight / 2) {
            const w = +g.select("rect").attr("width");
            floorX += w;
        }
    });

    const label = group.attr("data-label");
    removeCabinetDataByLabel(label);  // 先精准移除记录
    updateCabinetListDisplay();        // 再刷新价格表

}

//Update Delete Icon When Moving Cabinet Images
function updateDeleteBtns() { 
    const deleteBtns = d3.selectAll("g.cabinet .delete-btn");
    deleteBtns.each(function () {
        const btn = d3.select(this);
        const parentG = btn.node().parentElement;
        const rect = d3.select(parentG).select("rect");
        const startX = parseFloat(rect.attr("x"));
        const width = parseFloat(rect.attr("width"));
        btn.attr("x", startX + width - 10);
    });
}

//更新墙柜和地柜的水平位置数据
function updateWallAndFloorX() {
    wallX = 0;
    floorX = 0;
    svg.selectAll("g.cabinet").each(function () {
        const g = d3.select(this);
        const rect = g.select("rect");
        const x = +rect.attr("x");
        const y = +rect.attr("y");
        const w = +rect.attr("width");
        if (y < svgHeight / 2) {
            wallX = Math.max(wallX, x + w);
        } else {
            floorX = Math.max(floorX, x + w);
        }
    });
}

function compactLayout() {
    const wallCabinets = [];
    const floorCabinets = [];
    let pantryX = null;

    svg.selectAll("g.cabinet").each(function () {
        const g = d3.select(this);
        const rect = g.select("rect");
        if (!rect.node()) return;

        const label = g.select("text")?.text()?.toLowerCase() || "";
        const isPantry = label.includes("pantry");
        const y = +rect.attr("y");
        const x = +rect.attr("x");
        const width = +rect.attr("width");
        const isWall = y < svgHeight / 2;

        if (isPantry) pantryX = x;

        const info = { g, x, width };
        if (isWall) wallCabinets.push(info);
        else floorCabinets.push(info);
    });

    // 🧠 找出 pantry 左侧最靠近的 cabinet 右边界
    const leftWallMaxRight = Math.max(
        0,
        ...wallCabinets
            .filter(c => c.x + c.width <= pantryX)
            .map(c => c.x + c.width)
    );

    const leftFloorMaxRight = Math.max(
        0,
        ...floorCabinets
            .filter(c => c.x + c.width <= pantryX)
            .map(c => c.x + c.width)
    );

    const leftMostX = Math.max(leftWallMaxRight, leftFloorMaxRight); // ✅ 取靠右的靠拢

    // ⬅️ 重新布局 wall 行
    wallCabinets
        .filter(c => c.x + c.width <= pantryX)
        .sort((a, b) => a.x - b.x)
        .reduce((xCursor, cab) => {
            const dx = xCursor - cab.x;
            if (dx !== 0) moveGroupX(cab.g, dx);
            return xCursor + cab.width;
        }, leftMostX);

    // ⬅️ 重新布局 floor 行
    floorCabinets
        .filter(c => c.x + c.width <= pantryX)
        .sort((a, b) => a.x - b.x)
        .reduce((xCursor, cab) => {
            const dx = xCursor - cab.x;
            if (dx !== 0) moveGroupX(cab.g, dx);
            return xCursor + cab.width;
        }, leftMostX);

    updateWallAndFloorX();
    updateDeleteBtns();
    generateUnifiedBenchtop();
    updateKickboard();
}

// 辅助函数：移动 cabinet group 中所有元素的 x 坐标
function moveGroupX(group, dx) {
    group.selectAll("rect,text,line,.door-part").each(function () {
        const el = d3.select(this);
        if (el.attr("x")) el.attr("x", +el.attr("x") + dx);
        if (el.attr("x1")) el.attr("x1", +el.attr("x1") + dx);
        if (el.attr("x2")) el.attr("x2", +el.attr("x2") + dx);
    });

    group.selectAll("polygon").each(function () {
        const el = d3.select(this);
        const newPoints = el.attr("points").split(" ").map(pt => {
            const [px, py] = pt.split(",").map(Number);
            return `${px + dx},${py}`;
        }).join(" ");
        el.attr("points", newPoints);
    });
}



function calculatePantryGaps() {
    const pantryGroup = Array.from(document.querySelectorAll("g.cabinet")).find(g =>
        g.querySelector("text")?.textContent?.toLowerCase().includes("pantry")
    );

    if (!pantryGroup) {
        console.warn("❌ No pantry found for gap calculation.");
        return { wallGapMM: 0, floorGapMM: 0, pantryXmm: null };
    }

    const pantryRects = Array.from(pantryGroup.querySelectorAll("rect"));
    const pantryX = Math.min(...pantryRects.map(r => parseFloat(r.getAttribute("x")))) / scaleFactor;

    const wallRects = Array.from(document.querySelectorAll("g.cabinet rect")).filter(r => {
        const y = parseFloat(r.getAttribute("y"));
        const x = parseFloat(r.getAttribute("x")) / scaleFactor;
        const w = parseFloat(r.getAttribute("width")) / scaleFactor;
        return y < svgHeight / 2 && x < pantryX;
    });

    const floorRects = Array.from(document.querySelectorAll("g.cabinet rect")).filter(r => {
        const y = parseFloat(r.getAttribute("y"));
        const x = parseFloat(r.getAttribute("x")) / scaleFactor;
        const w = parseFloat(r.getAttribute("width")) / scaleFactor;
        return y > svgHeight / 2 && x < pantryX;
    });

    const maxWallEndMM = Math.max(0, ...wallRects.map(r =>
        parseFloat(r.getAttribute("x")) / scaleFactor + parseFloat(r.getAttribute("width")) / scaleFactor
    ));

    const maxFloorEndMM = Math.max(0, ...floorRects.map(r =>
        parseFloat(r.getAttribute("x")) / scaleFactor + parseFloat(r.getAttribute("width")) / scaleFactor
    ));

    const wallGapMM = pantryX - maxWallEndMM;
    const floorGapMM = pantryX - maxFloorEndMM;

    // ✅ 记录上一次 wall/floor 终点位置，用于判断是否确实被挤压了
    window.lastWallEndMM = maxWallEndMM;
    window.lastFloorEndMM = maxFloorEndMM;

    window.wallGapMM = wallGapMM;
    window.floorGapMM = floorGapMM;
    window.pantryXmm = pantryX;

    console.log("🧮 Pantry gap updated:", wallGapMM.toFixed(1), floorGapMM.toFixed(1));
    return { wallGapMM, floorGapMM, pantryXmm: pantryX };
}

function updatePantryAfterLeftChange() {
    window.pantryJustMoved = false;  // ✅ 每次重新允许 pantry 进行移动判断
    const { wallGapMM, floorGapMM, pantryXmm } = calculatePantryGaps();

    const pantryG = Array.from(document.querySelectorAll("g.cabinet")).find(g =>
        g.querySelector("text")?.textContent?.toLowerCase().includes("pantry")
    );

    if (!pantryG) {
        console.warn("❌ No pantry found during updatePantryAfterLeftChange");
        return;
    }

    const pantryRect = pantryG.querySelector("rect");
    const pantryX = parseFloat(pantryRect.getAttribute("x"));

    let isOverlapped = false;
    svg.selectAll("g.cabinet rect").each(function () {
        const r = d3.select(this);
        const x = +r.attr("x");
        const w = +r.attr("width");
        const y = +r.attr("y");
        if (x + w > pantryX - 1 && x < pantryX && y !== pantryRect.getAttribute("y")) {
            isOverlapped = true;
        }
    });

    if (isOverlapped) {
        console.log("⚠️ Pantry detected left overlap, force update gaps.");
        calculatePantryGaps();  // 强制重算
    }


    // ✅ Case 1: 左侧重叠 ⇒ 向右移
    const shouldMoveRight =
        (wallGapMM < 0 && pantryXmm < window.lastWallEndMM) ||
        (floorGapMM < 0 && pantryXmm < window.lastFloorEndMM);

    if (shouldMoveRight) {
        const moveByMM = Math.max(
            wallGapMM < 0 ? -wallGapMM : 0,
            floorGapMM < 0 ? -floorGapMM : 0
        );
        const moveByPx = moveByMM * scaleFactor;

        tryMovePantryRight(moveByPx);
        window.pantryXmm += moveByMM;
        window.wallGapMM += moveByMM;
        window.floorGapMM += moveByMM;

        console.log(`➡️ Pantry moved RIGHT by ${moveByMM} mm → new gap: wall=${window.wallGapMM.toFixed(1)}, floor=${window.floorGapMM.toFixed(1)}`);
        return;
    }

    // ✅ Case 2: 左侧两个 gap 都存在 ⇒ 向左移 min(gap)
    if (wallGapMM > 0 && floorGapMM > 0) {
        const moveByMM = Math.min(wallGapMM, floorGapMM);
        const moveByPx = moveByMM * scaleFactor;

        tryMovePantryLeft(moveByPx);
        window.pantryXmm -= moveByMM;

        if (wallGapMM <= floorGapMM) {
            window.wallGapMM = 0;
            window.floorGapMM -= moveByMM;
        } else {
            window.floorGapMM = 0;
            window.wallGapMM -= moveByMM;
        }

        console.log(`⬅️ Pantry moved LEFT by ${moveByMM} mm → new gap: wall=${window.wallGapMM.toFixed(1)}, floor=${window.floorGapMM.toFixed(1)}`);
        return;
    }

    // ✅ Case 3: 仅有一边 gap 或 gap = 0 ⇒ 不动
    console.log("🛑 Pantry does not move (gap exists but pantry not pushed or pulled).");

}
//Choice: Move Left After Delete
function tryMovePantryLeft(moveBy) {
    if (moveBy <= 0 || window.pantryJustMoved) return;  
    window.pantryJustMoved = true;  

    const pantryG = Array.from(document.querySelectorAll("g.cabinet")).find(g =>
        g.querySelector("text")?.textContent?.toLowerCase().includes("pantry")
    );
    if (!pantryG) return;

    console.log(`⬅️ Move pantry left: ${moveBy}px (= ${(moveBy / scaleFactor).toFixed(1)}mm)`);

    // ✅ 移动 pantry 内所有元素
    pantryG.querySelectorAll("rect, text, line, .door-part, .kickboard").forEach(el => {
        if (el.hasAttribute("x"))  el.setAttribute("x", parseFloat(el.getAttribute("x")) - moveBy);
        if (el.hasAttribute("x1")) el.setAttribute("x1", parseFloat(el.getAttribute("x1")) - moveBy);
        if (el.hasAttribute("x2")) el.setAttribute("x2", parseFloat(el.getAttribute("x2")) - moveBy);
    });

    // ✅ 移动 polygon 点
    pantryG.querySelectorAll("polygon").forEach(p => {
        const points = p.getAttribute("points").trim().split(" ").map(pt => {
            const [px, py] = pt.split(",").map(Number);
            return `${px - moveBy},${py}`;
        });
        p.setAttribute("points", points.join(" "));
    });

    // ✅ 让 pantry 右边所有 cabinet 一起右移 moveBy
    svg.selectAll("g.cabinet").each(function () {
        const g = d3.select(this);
        const rect = g.select("rect");
        const x = +rect.attr("x");

        if (x > window.pantryXmm * scaleFactor) {
            g.selectAll("rect,text,line,.door-part").each(function () {
                const el = d3.select(this);
                if (el.attr("x") !== null) el.attr("x", +el.attr("x") - moveBy);
                if (el.attr("x1") !== null) el.attr("x1", +el.attr("x1") - moveBy);
                if (el.attr("x2") !== null) el.attr("x2", +el.attr("x2") - moveBy);
            });

            g.selectAll("polygon").each(function () {
                const el = d3.select(this);
                const points = el.attr("points").split(" ").map(p => {
                    const [px, py] = p.split(",").map(Number);
                    return `${px - moveBy},${py}`;
                });
                el.attr("points", points.join(" "));
            });
        }
    });


    updateWallAndFloorX();
    updateDeleteBtns();
    
    // ✅ 移动 pantry 右侧所有 benchtop（line）
    const pantryRect = Array.from(document.querySelectorAll("g.cabinet rect")).find(r =>
        r.closest("g.cabinet")?.querySelector("text")?.textContent?.toLowerCase().includes("pantry")
    );
    const pantryX = pantryRect ? +pantryRect.getAttribute("x") : 0;

    svg.selectAll("rect.benchtop").each(function () {
        const rect = d3.select(this);
        const x = +rect.attr("x");
        if (x >= pantryX) {
            rect.attr("x", x - moveBy);
        }
    });

    // ✅ 正确重绘 kickboard（移动 pantry 后统一刷新所有 floor kickboard）
    svg.selectAll("rect.kickboard").remove();
    svg.selectAll("g.cabinet").each(function () {
        const g = d3.select(this);
        const rect = g.select("rect");
        if (!rect.node()) return;
        const x = +rect.attr("x");
        const y = +rect.attr("y");
        const width = +rect.attr("width");

        const labelText = g.select("text").text().toLowerCase();
        const isFloor = labelText.includes("pantry") || y > svgHeight / 2;
        if (isFloor) {
            drawKickboard(g, x, width);
        }
    });


}


function tryMovePantryRight(moveBy) {
    if (moveBy <= 0 || window.pantryJustMoved) return;

    const pantryG = Array.from(document.querySelectorAll("g.cabinet")).find(g =>
        g.querySelector("text")?.textContent?.toLowerCase().includes("pantry")
    );
    if (!pantryG) return;

    console.log(`➡️ Move pantry right: ${moveBy}px (= ${(moveBy / scaleFactor).toFixed(1)}mm)`);

    // ✅ 标记已移动，防止重复
    window.pantryJustMoved = true;

    pantryG.querySelectorAll("rect, text, line, .door-part, .kickboard").forEach(el => {
        if (el.hasAttribute("x"))  el.setAttribute("x", parseFloat(el.getAttribute("x")) + moveBy);
        if (el.hasAttribute("x1")) el.setAttribute("x1", parseFloat(el.getAttribute("x1")) + moveBy);
        if (el.hasAttribute("x2")) el.setAttribute("x2", parseFloat(el.getAttribute("x2")) + moveBy);
    });

    pantryG.querySelectorAll("polygon").forEach(p => {
        const points = p.getAttribute("points").trim().split(" ").map(pt => {
            const [px, py] = pt.split(",").map(Number);
            return `${px + moveBy},${py}`;
        });
        p.setAttribute("points", points.join(" "));
    });
    // ✅ 同步更新 pantryXmm
    window.pantryXmm += moveBy / scaleFactor;

    // ✅ 同步更新 wallGap / floorGap
    window.wallGapMM += moveBy / scaleFactor;
    window.floorGapMM += moveBy / scaleFactor;
    // ✅ 让 pantry 右边所有 cabinet 一起右移 moveBy
    svg.selectAll("g.cabinet").each(function () {
        const g = d3.select(this);
        const rect = g.select("rect");
        const x = +rect.attr("x");

        if (x > window.pantryXmm * scaleFactor) {
            g.selectAll("rect,text,line,.door-part").each(function () {
                const el = d3.select(this);
                if (el.attr("x") !== null) el.attr("x", +el.attr("x") + moveBy);
                if (el.attr("x1") !== null) el.attr("x1", +el.attr("x1") + moveBy);
                if (el.attr("x2") !== null) el.attr("x2", +el.attr("x2") + moveBy);
            });

            g.selectAll("polygon").each(function () {
                const el = d3.select(this);
                const points = el.attr("points").split(" ").map(p => {
                    const [px, py] = p.split(",").map(Number);
                    return `${px + moveBy},${py}`;
                });
                el.attr("points", points.join(" "));
            });
        }
        // ✅ 重绘 kickboard（与 tryMovePantryLeft 保持一致）
        svg.selectAll("rect.kickboard").remove();
        svg.selectAll("g.cabinet").each(function () {
            const g = d3.select(this);
            const rect = g.select("rect");
            const x = +rect.attr("x");
            const y = +rect.attr("y");
            const width = +rect.attr("width");
            const labelText = g.select("text").text().toLowerCase();
            const isFloor = labelText.includes("pantry") || y > svgHeight / 2;
            if (isFloor) {
                drawKickboard(g, x, width);
            }
        });

    });

    updateWallAndFloorX();
    updateDeleteBtns();

    // ✅ 移动 pantry 右侧所有 benchtop（line）
    const pantryRect = Array.from(document.querySelectorAll("g.cabinet rect")).find(r =>
        r.closest("g.cabinet")?.querySelector("text")?.textContent?.toLowerCase().includes("pantry")
    );
    const pantryX = pantryRect ? +pantryRect.getAttribute("x") : 0;

    svg.selectAll("rect.benchtop").each(function () {
        const rect = d3.select(this);
        const x = +rect.attr("x");
        if (x >= pantryX) {
            rect.attr("x", x + moveBy);
        }
    });


    // ✅ 重绘 kickboard
    svg.selectAll("rect.kickboard").remove();
    svg.selectAll("g.cabinet").each(function () {
        const g = d3.select(this);
        const rect = g.select("rect");
        if (!rect.node()) return;
        const x = +rect.attr("x");
        const y = +rect.attr("y");
        const width = +rect.attr("width");
        const labelText = g.select("text").text().toLowerCase();
        const isFloor = labelText.includes("pantry") || y > svgHeight / 2;
        if (isFloor) {
            drawKickboard(g, x, width);
        }
    });
}


function moveLeftAfterDelete(deletedRect) {
    
    const deletedX = parseFloat(deletedRect.getAttribute("x"));
    const deletedY = parseFloat(deletedRect.getAttribute("y"));
    const deletedWidth = parseFloat(deletedRect.getAttribute("width"));

    const group = d3.select(deletedRect.closest("g.cabinet"));
    const cabinetLabel = group.select("text").text().toLowerCase();
    const isPantry = cabinetLabel.includes("pantry");

    if (deletedWidth === 0) {
        console.log("🚫 deletedWidth = 0, skip moving");
        return;
    }
    
    let pantryRect = null;
    let canPantryMove = false;
    if (!isPantry) {
        const result = calculatePantryGaps();
        pantryRect = document.querySelector("g.cabinet text")
            ? document.querySelector("g.cabinet text").parentNode.querySelector("rect")
            : null;
        canPantryMove = result.wallGapMM > 0 && result.floorGapMM > 0;
    }


    // ✅ pantry 会驱动上下两层一起左移
    const moveFilter = (x, y) => {
        const isWallDeleted = deletedY < svgHeight / 2;
        const isWall = y < svgHeight / 2;
        const isPantryDeleted = cabinetLabel.includes("pantry");
    
        if (isPantryDeleted) {
        const pantryWidthMM = deletedWidth / scaleFactor;
        const wallMoveByMM = pantryWidthMM + (window.wallGapMM || 0);
        const floorMoveByMM = pantryWidthMM + (window.floorGapMM || 0);

        if (x > deletedX) {
            if (isWall) {
                return { move: true, moveByPx: wallMoveByMM * scaleFactor };
            } else {
                return { move: true, moveByPx: floorMoveByMM * scaleFactor };
            }
        }
        return { move: false };
    }
    
        // Origin logic
        if (pantryRect && deletedX < window.pantryXmm * scaleFactor) {
            const pantryRightBoundary = window.pantryXmm * scaleFactor;
            // Exclude pantry and cabinet to its right
            if (x >= pantryRightBoundary) return { move: false };

            if (isWallDeleted === isWall && x > deletedX && x < window.pantryXmm * scaleFactor) {
                return { move: true, moveByPx: deletedWidth };
            }
            return { move: false };
        }
    
        if (x <= deletedX) return { move: false };
        if (isWallDeleted === isWall && x > deletedX) {
            return { move: true, moveByPx: deletedWidth };
        }
        return { move: false };
    };

    svg.selectAll("g.cabinet").each(function () {
    const g = d3.select(this);

    const isRightCorner = g.attr("data-corner") === "true" && g.attr("data-corner-right") === "true";
    const isDeletedCabinet = g.select("rect").node() === deletedRect;

    if (isRightCorner && !isDeletedCabinet) return;

    g.selectAll("rect, text, line, .door-part, rect.kickboard").each(function () {
        const el = d3.select(this);
        const x = parseFloat(el.attr("x") || el.attr("x1"));
        const y = parseFloat(el.attr("y") || el.attr("y1"));
        const moveInfo = moveFilter(x, y);
        if (moveInfo && moveInfo.move) {
            if (el.attr("x") != null) el.attr("x", x - moveInfo.moveByPx);
            if (el.attr("x1") != null) el.attr("x1", x - moveInfo.moveByPx);
            if (el.attr("x2") != null) el.attr("x2", +el.attr("x2") - moveInfo.moveByPx);
        }
    });

    // ✅ 替换 polygon 段为下方安全逻辑
    g.selectAll("polygon").each(function () {
        const p = d3.select(this);
        const bbox = p.node().getBBox();
        const x = bbox.x;
        const y = bbox.y;

        if (typeof deletedWidth !== 'number' || isNaN(deletedWidth)) {
            console.warn("⚠️ deletedWidth is invalid, skipping polygon move");
            return;
        }

        const moveInfo = moveFilter(x, y);
        if (moveInfo && moveInfo.move) {
            const pointsStr = p.attr("points");
            if (pointsStr && pointsStr.trim().length > 0) {
                const newPoints = pointsStr.trim().split(" ").map(pt => {
                    const [px, py] = pt.split(",").map(Number);
                    if (isNaN(px) || isNaN(py)) {
                        console.warn("⚠️ Invalid point:", pt);
                        return pt;
                    }
                    return `${px - moveInfo.moveByPx},${py}`;
                }).join(" ");
                p.attr("points", newPoints);
            }
        }
    });
});
    
    updateDeleteBtns();

    // ✅ 重新计算 wallX / floorX
    updateWallAndFloorX();


    // ✅ 重新绘制所有 kickboard（pantry + floor）
    svg.selectAll("rect.kickboard").remove();
    svg.selectAll("g.cabinet").each(function () {
        const g = d3.select(this);
        const rect = g.select("rect");
        const x = +rect.attr("x");
        const y = +rect.attr("y");
        const width = +rect.attr("width");
        const labelText = g.select("text").text().toLowerCase();
        const isFloor = labelText.includes("pantry") || y > svgHeight / 2;

        if (isFloor) {
            drawKickboard(g, x, width);
        }
    });

    // ✅ 尝试 pantry 自动左移
    updatePantryAfterLeftChange();
    window.pantryJustMoved = false;
    
    // ✅ 如果删的是 pantry，最后才清空状态
    if (isPantry) {
        window.pantryXmm = null;
        window.wallGapMM = null;
        window.floorGapMM = null;
    }
generateUnifiedBenchtop();   
}

function replaceAfterDelete(rect) {
    const deletedX = parseFloat(rect.getAttribute("x"));
    const deletedY = parseFloat(rect.getAttribute("y"));
    const deletedWidth = parseFloat(rect.getAttribute("width"));
    const isWallCabinet = deletedY < svgHeight / 2;

    const originalCabinetGroup = d3.select(rect.closest("g.cabinet"));

    // 获取 label 判断是否是 pantry
    let cabinetLabel = "";
    const el = originalCabinetGroup.node();
    if (el?.dataset?.subtype) {
        cabinetLabel = el.dataset.subtype.toLowerCase();
    } else {
        const textElements = originalCabinetGroup.selectAll("text").nodes();
        for (const t of textElements) {
            const value = d3.select(t).text().toLowerCase().trim();
            if (value !== "✖" && value.length > 8 && /[a-z]/.test(value)) {
                cabinetLabel = value;
                break;
            }
        }
    }

    const isPantry = cabinetLabel.includes("pantry");
    const cabinetType = isPantry ? "floor" : (isWallCabinet ? "wall" : "floor");

    // ✅ 构建替换弹窗
const replacementModal = document.createElement("div");
replacementModal.id = "replacementModal";
replacementModal.style.cssText = `
    display:block; position:fixed; top:30%; left:50%;
    transform:translateX(-50%); background:white;
    padding:20px; border:1px solid #ccc; z-index:1000;
    box-shadow: 0 4px 12px rgba(0,0,0,0.2);`;

replacementModal.innerHTML = `
    <h3 style="margin-bottom:15px;">Select Replacement Cabinet</h3>
    <select id="replacementSubType" style="margin:5px; display:block;"></select>
    <select id="replacementSize" style="margin:5px; display:block;" disabled></select>
    <button id="confirmReplacement" style="margin:5px;">Confirm</button>
    <button id="cancelReplacement" class="danger-btn" style="margin:5px;">Cancel</button>
`;

document.body.appendChild(replacementModal);

// ✅ 正确获取弹窗内的两个下拉框：必须使用 replacementModal.querySelector
const replacementSubType = replacementModal.querySelector("#replacementSubType");
const replacementSize = replacementModal.querySelector("#replacementSize");

// ✅ 清空下拉框内容
replacementSubType.innerHTML = "";
replacementSize.innerHTML = "";

// ✅ 添加默认项
const defaultSub = document.createElement("option");
defaultSub.value = "";
defaultSub.textContent = "-- Select Subtype --";
replacementSubType.appendChild(defaultSub);

const defaultSize = document.createElement("option");
defaultSize.value = "";
defaultSize.textContent = "-- Select Size --";
replacementSize.appendChild(defaultSize);
replacementSize.disabled = true;

// ✅ 只添加非 pantry 子类型
const subtypes = cabinetData[cabinetType];
const blockedSubtypes = ["pantry", "pantries", "pantries (corner)", "pantry (corner)"];

if (subtypes) {
    Object.keys(subtypes).forEach(sub => {
        const lower = sub.toLowerCase();
        if (blockedSubtypes.some(block => lower.includes(block))) return;
        if (lower.includes("corner")) return;

        const option = document.createElement("option");
        option.value = sub;
        option.textContent = sub;
        replacementSubType.appendChild(option);
    });
}
    

    replacementSubType.addEventListener("change", function () {
        const sub = this.value;
        replacementSize.innerHTML = `<option value="">-- Select --</option>`;
        if (cabinetData[cabinetType][sub]) {
            replacementSize.disabled = false;
            cabinetData[cabinetType][sub].forEach((item, i) => {
                const option = document.createElement("option");
                option.value = i;
                option.textContent = item.label;
                replacementSize.appendChild(option);
            });
        } else {
            replacementSize.disabled = true;
        }
    });

    document.getElementById("confirmReplacement").addEventListener("click", function () {
        const sub = replacementSubType.value;
        const index = replacementSize.value;
        if (!sub || index === "") {
            showModal("Please select all options");
            return;
        }

        const item = cabinetData[cabinetType][sub][index];
        const newWidth = item.W * scaleFactor;
        const widthDiff = newWidth - deletedWidth;

        const isCorner = sub.toLowerCase().includes("corner");
        if (isCorner) {
            const isAtEdge = (isWallCabinet ? wallX === 0 : floorX === 0);
            if (!isAtEdge) {
                alert("Corner cabinets can only be placed at the leftmost or rightmost side.");
                return;
            }
        }

        const pantryRect = Array.from(document.querySelectorAll("g.cabinet rect"))
        .find(r => r.closest("g.cabinet").querySelector("text")?.textContent?.toLowerCase().includes("pantry"));

    const pantryX = pantryRect ? +pantryRect.getAttribute("x") : null;

    const moveFilter = (x, y, el) => {
        const isPantry = el.closest("g.cabinet")?.querySelector("text")?.textContent?.toLowerCase().includes("pantry");
        if (isPantry) return false;
        const isWallRow = y < svgHeight / 2;
        const isFloorRow = y > svgHeight / 2;
        const isSameRow = isWallCabinet ? isWallRow : isFloorRow;
        const isRightOfDeleted = x >= deletedX + deletedWidth;

        // ✅ Key judgment: if pantry exists and current cabinet is on the right side of pantry, 
        // and the replaced cabinet is on the left side of pantry, block the right shift.
        if (pantryX !== null && deletedX < pantryX && x >= pantryX) return false;

        return isSameRow && isRightOfDeleted;
    };

        
        

        function moveElements(selector, updateFn) {
            Array.from(document.querySelectorAll(selector)).forEach(el => {
                const x = parseFloat(el.getAttribute("x") || el.getAttribute("x1"));
                const y = parseFloat(el.getAttribute("y") || el.getAttribute("y1"));
                if (moveFilter(x, y, el)) updateFn(el);
            });
        }

        // ✅ 右侧 cabinet 根据宽度差平移
        if (widthDiff !== 0) {
            moveElements("g.cabinet rect", el => {
                el.setAttribute("x", parseFloat(el.getAttribute("x")) + widthDiff);
            });

            moveElements("g.cabinet text", el => {
                el.setAttribute("x", parseFloat(el.getAttribute("x")) + widthDiff);
            });

            moveElements("g.cabinet line", el => {
                el.setAttribute("x1", parseFloat(el.getAttribute("x1")) + widthDiff);
                el.setAttribute("x2", parseFloat(el.getAttribute("x2")) + widthDiff);
            });

            moveElements("g.cabinet .door-part", el => {
                el.setAttribute("x", parseFloat(el.getAttribute("x")) + widthDiff);
            });

            moveElements("g.cabinet rect.kickboard", el => {
                el.setAttribute("x", parseFloat(el.getAttribute("x")) + widthDiff);
            });

            Array.from(document.querySelectorAll("g.cabinet polygon")).forEach(p => {
                const bbox = p.getBBox();
                const x = bbox.x;
                const y = bbox.y;
                if (moveFilter(x, y, p)) {
                    const points = p.getAttribute("points").trim().split(" ").map(pt => {
                        const [px, py] = pt.split(",").map(Number);
                        return [px + widthDiff, py];
                    });
                    p.setAttribute("points", points.map(p => p.join(",")).join(" "));
                }
            });
        }

        // ✅ pantry ➜ floor 的话，右侧 wall 柜体左移 deletedWidth
       if (isPantry && cabinetType === "floor") {
            const pantryWidthMM = deletedWidth / scaleFactor;
            const newCabinetWidthMM = parseFloat(sizeSelect.selectedOptions[0].textContent) || 0;
            const wallGapMM = window.wallGapMM || 0;
            const floorGapMM = window.floorGapMM || 0;

            const moveWallByMM = pantryWidthMM + wallGapMM;
            const moveWallByPx = moveWallByMM * scaleFactor;

            const moveFloorByMM = pantryWidthMM - newCabinetWidthMM + floorGapMM;
            const moveFloorByPx = moveFloorByMM * scaleFactor;

            svg.selectAll("g.cabinet").each(function () {
                const g = d3.select(this);
                const rect = g.select("rect");
                if (!rect.node()) return;

                const x = +rect.attr("x");
                const y = +rect.attr("y");
                const isWall = y < svgHeight / 2;
                const isFloor = y > svgHeight / 2;

                if (isWall && x > deletedX) {
                    // ✅ wall 行 cabinet 全部左移 pantry 宽度 + wallGapMM
                    g.selectAll("rect,text,line,.door-part").each(function () {
                        const el = d3.select(this);
                        if (el.attr("x")) el.attr("x", +el.attr("x") - moveWallByPx);
                        if (el.attr("x1")) el.attr("x1", +el.attr("x1") - moveWallByPx);
                        if (el.attr("x2")) el.attr("x2", +el.attr("x2") - moveWallByPx);
                    });

                    g.selectAll("polygon").each(function () {
                        const el = d3.select(this);
                        const newPoints = el.attr("points").split(" ").map(pt => {
                            const [px, py] = pt.split(",").map(Number);
                            return `${px - moveWallByPx},${py}`;
                        });
                        el.attr("points", newPoints.join(" "));
                    });
                }

                if (isFloor && x >= deletedX) {
                    // ✅ floor 行包括替换 cabinet 全部左移 pantry 空隙差 + floorGap
                    g.selectAll("rect,text,line,.door-part").each(function () {
                        const el = d3.select(this);
                        if (el.attr("x")) el.attr("x", +el.attr("x") - moveFloorByPx);
                        if (el.attr("x1")) el.attr("x1", +el.attr("x1") - moveFloorByPx);
                        if (el.attr("x2")) el.attr("x2", +el.attr("x2") - moveFloorByPx);
                    });

                    g.selectAll("polygon").each(function () {
                        const el = d3.select(this);
                        const newPoints = el.attr("points").split(" ").map(pt => {
                            const [px, py] = pt.split(",").map(Number);
                            return `${px - moveFloorByPx},${py}`;
                        });
                        el.attr("points", newPoints.join(" "));
                    });
                }
            });
        }




        // ✅ Delete the original group and generate a new cabinet (always in place)
        const label = originalCabinetGroup.attr("data-label");
        removeCabinetDataByLabel(label);

        // 🛑 Do not delete immediately! First clone original width
        const oldWidthMM = deletedWidth / scaleFactor;
        
        originalCabinetGroup.remove();
        window.replacementX = deletedX;

        // ✅ Temporarily set the main interface drop-down box value (to prevent generateCabinet calibration failure)
        typeSelect.value = cabinetType;

        // 🧠 如果 sub 不在下拉列表里，就手动添加（避免 value 不合法被清空）
        if (![...subSelect.options].some(o => o.value === sub)) {
            const opt = document.createElement("option");
            opt.value = sub;
            opt.textContent = sub;
            subSelect.appendChild(opt);
        }
        subSelect.value = sub;

        if (![...sizeSelect.options].some(o => o.value === index)) {
            const opt = document.createElement("option");
            opt.value = index;
            opt.textContent = item.label;
            sizeSelect.appendChild(opt);
        }
        sizeSelect.value = index;

        generateCabinet(deletedX);

        // ✅ 重画 kickboard，更新删除按钮
        svg.selectAll("rect.kickboard").remove();
        svg.selectAll("g.cabinet").each(function () {
            const g = d3.select(this);
            const rect = g.select("rect");
            const x = +rect.attr("x");
            const y = +rect.attr("y");
            const width = +rect.attr("width");
            const labelText = g.select("text").text().toLowerCase();
            const isFloor = labelText.includes("pantry") || y > svgHeight / 2;
            if (isFloor) {
                drawKickboard(g, x, width);
            }
        });

        // ✅ Cabinet 添加完毕，延迟检查 pantry 是否需要移动
        setTimeout(() => {
            calculatePantryGaps();   
            window.pantryJustMoved = false;  // ✅ 允许再次判断移动
            updatePantryAfterLeftChange();
            updateDeleteBtns();
        }, 50);
        
        updateDeleteBtns();
        document.body.removeChild(replacementModal);
        if (replacementModal?.parentNode) {
            replacementModal.parentNode.removeChild(replacementModal);
        }
        
        updateCabinetListDisplay();
    });

    document.getElementById("cancelReplacement").addEventListener("click", function () {
        document.body.removeChild(replacementModal);
    });
}



function addOnTheRight(addRect) {
    const baseCabinetG = addRect.closest("g.cabinet");
    const rects = baseCabinetG.querySelectorAll("rect");
    const addX = Math.max(...Array.from(rects).map(r => {
        const x = parseFloat(r.getAttribute("x") || 0);
        const w = parseFloat(r.getAttribute("width") || 0);
        return x + w;
    }));

    const baseY = parseFloat(addRect.getAttribute("y"));
    const isWallCabinet = baseY < svgHeight / 2;
    const cabinetType = isWallCabinet ? "wall" : "floor";

    const replacementModal = document.createElement("div");
    replacementModal.id = "addRightModal";
    replacementModal.style.cssText = "display:block; position:fixed; top:30%; left:50%; transform:translateX(-50%); background:white; padding:20px; border:1px solid #ccc; z-index:1000; box-shadow: 0 4px 12px rgba(0,0,0,0.2);";

    replacementModal.innerHTML = `
        <h3 style="margin-bottom:15px;">Select Cabinet to Add on Right</h3>
        <select id="addRightSubType" style="margin:5px; display:block;">
            <option value="">-- Select Subtype --</option>
        </select>
        <select id="addRightSize" style="margin:5px; display:block;" disabled>
            <option value="">-- Select Size --</option>
        </select>
        <button id="confirmAddRight" style="margin:5px;">Confirm</button>
        <button id="cancelAddRight" class="danger-btn" style="margin:5px;">Cancel</button>
    `;
    document.body.appendChild(replacementModal);

    const subSelectEl = document.getElementById("addRightSubType");
    const sizeSelectEl = document.getElementById("addRightSize");

    if (cabinetData[cabinetType]) {
        Object.keys(cabinetData[cabinetType]).forEach(sub => {
            const lowerSub = sub.toLowerCase();
        // 🚫 排除 pantry 和 corner 类型
            if (lowerSub.includes("pantries")) return;
            if (lowerSub.includes("corner")) return;

            const option = document.createElement("option");
            option.value = sub;
            option.textContent = sub;
            subSelectEl.appendChild(option);
        });
    }

    subSelectEl.addEventListener("change", function () {
        const sub = this.value;
        sizeSelectEl.innerHTML = `<option value="">-- Select --</option>`;
        if (cabinetData[cabinetType] && cabinetData[cabinetType][sub]) {
            sizeSelectEl.disabled = false;
            cabinetData[cabinetType][sub].forEach((item, i) => {
                const option = document.createElement("option");
                option.value = i;
                option.textContent = item.label;
                sizeSelectEl.appendChild(option);
            });
        } else {
            sizeSelectEl.disabled = true;
        }
    });

    document.getElementById("confirmAddRight").addEventListener("click", function () {
        calculatePantryGaps();           
        window.pantryJustMoved = false; 
        const sub = subSelectEl.value;
        const index = sizeSelectEl.value;
        if (!sub || index === "") {
            showModal("Please select all options");
            return;
        }

        const item = cabinetData[cabinetType][sub][index];
        const newWidth = item.W * scaleFactor;
        const isCorner = sub.toLowerCase().includes("corner");
        if (isCorner) {
            const isAtEdge = (isWallCabinet ? wallX === 0 : floorX === 0);
            if (!isAtEdge) {
                alert("Corner cabinets can only be placed at the leftmost or rightmost side.");
                return;
            }
        }

        typeSelect.value = cabinetType;
        subSelect.innerHTML = `<option value="">-- Select --</option>`;
        Object.keys(cabinetData[cabinetType]).forEach(s => {
            // ✅ 如果当前是 floor 且 sub 包含 pantry，则跳过
            if (cabinetType === "floor" && sub.toLowerCase().includes("pantry")) return;

            const option = document.createElement("option");
            option.value = s;
            option.textContent = s;
            subSelect.appendChild(option);
        });
        subSelect.value = sub;

        sizeSelect.innerHTML = `<option value="">-- Select --</option>`;
        cabinetData[cabinetType][sub].forEach((it, i) => {
            const option = document.createElement("option");
            option.value = i;
            option.textContent = it.label;
            sizeSelect.appendChild(option);
        });
        sizeSelect.value = index;

        let moveRightAmount = newWidth;

        if (isWallCabinet) {
            let minRightCabinetX = Infinity;
            svg.selectAll("g.cabinet rect").each(function () {
                const x = parseFloat(this.getAttribute("x"));
                const y = parseFloat(this.getAttribute("y"));
                if (y < svgHeight / 2 && x >= addX - 0.5) {
                    minRightCabinetX = Math.min(minRightCabinetX, x);
                }
            });
            const rawGap = minRightCabinetX - addX;
            const gap = Math.max(0, rawGap);
            moveRightAmount = newWidth > gap ? newWidth - gap : 0;
        }
        else {
            let minRightFloorCabinetX = Infinity;
            svg.selectAll("g.cabinet rect").each(function () {
                const x = parseFloat(this.getAttribute("x"));
                const y = parseFloat(this.getAttribute("y"));
                if(y > svgHeight /2 && x >= addX - 0.5) {
                    minRightFloorCabinetX = Math.min(minRightFloorCabinetX, x);
                }
            });
        
            const rawGap = minRightFloorCabinetX - addX;
            const gap = Math.max(0, rawGap);
            moveRightAmount = newWidth > gap ? newWidth - gap : 0;

            // ✅ Pantry 特别判断：如果 pantry 在右侧但新组件宽度超出了 gap，需要额外右移
            const pantryX = typeof window.pantryXmm === 'number' ? window.pantryXmm * scaleFactor : null;
            
            if (pantryX !== null && addX < pantryX) {
                const pantryLeftGap = pantryX - addX;
                if (newWidth > pantryLeftGap) {
                    moveRightAmount = Math.max(moveRightAmount, newWidth - pantryLeftGap);
                }
            }
        }
      
        if (moveRightAmount > 0) {
            shiftRightFrom(addX, moveRightAmount, isWallCabinet);
            updateWallAndFloorX();
        }
        
        window.replacementX = addX;
        window.skipOverlapCheck = true;
        generateCabinet();
        window.skipOverlapCheck = false;

        updateDeleteBtns();
        document.body.removeChild(replacementModal);
        updateCabinetListDisplay();
        setTimeout(() => {
            updatePantryAfterLeftChange();
        }, 50);
    });

    document.getElementById("cancelAddRight").addEventListener("click", function () {
        document.body.removeChild(replacementModal);
    });

   
    function shiftRightFrom(xThreshold, moveBy, isWall) {
        const pantryG = Array.from(document.querySelectorAll("g.cabinet")).find(g =>
            g.querySelector("text")?.textContent?.toLowerCase().includes("pantry")
        );

        const pantryRect = pantryG?.querySelector("rect");
        const pantryX = pantryRect ? +pantryRect.getAttribute("x") : Infinity;
        const pantryW = pantryRect ? +pantryRect.getAttribute("width") : 0;
        const pantryRight = pantryX + pantryW;
        const pantryY = pantryRect ? +pantryRect.getAttribute("y") : 0;
        const pantryExists = pantryRect !== undefined;
        const shouldShiftPantryMode = pantryExists && xThreshold < pantryX - 0.5;

        if (shouldShiftPantryMode) {
            // ✅ pantry 存在，且添加在 pantry 左边：整体右移 pantry + 右侧组件（上下两排）
            svg.selectAll("g.cabinet").each(function () {
                const g = d3.select(this);
                const rect = g.select("rect");
                const x = +rect.attr("x");
                const y = +rect.attr("y");

                const isWallRow = y < svgHeight / 2;
                const isFloorRow = y > svgHeight / 2;
                const isRightOfPantry = x >= pantryX - 0.5;

                if ((isFloorRow && isRightOfPantry) || (isWallRow && isRightOfPantry)) {
                    moveGroupX(g, moveBy);
                }
            });

            // ✅ 更新 pantry 状态
            window.pantryXmm += moveBy / scaleFactor;
            window.wallGapMM += moveBy / scaleFactor;
            window.floorGapMM += moveBy / scaleFactor;

        } else {
            // ✅ 无 pantry 或在 pantry 右边添加：只右移当前行右侧组件
            svg.selectAll("g.cabinet").each(function () {
                const g = d3.select(this);
                const rect = g.select("rect");
                const x = +rect.attr("x");
                const y = +rect.attr("y");
                const isCurrentWall = y < svgHeight / 2;
                const sameRow = isCurrentWall === isWall;

                if (sameRow && x >= xThreshold - 0.5) {
                    moveGroupX(g, moveBy);
                }
            });
        }

        updateWallAndFloorX();
        updateDeleteBtns();
    }

}


//cost

function generatePriceKey(type, item) {
    const cleanLabel = item.label.replace("(No Frame)", "").trim();
    const doorPrefix = cleanLabel.split(",")[0].trim();

    // ✅ Pantry corner
    if (cleanLabel.toLowerCase().includes("corner pantry")) {
        const match = cleanLabel.match(/(\d+)W\s*x\s*(\d+)H\s*x\s*(\d+)D/i);
        if (match) {
            const W = match[1];
            const H = match[2];
            const D = match[3];
            const count = doorPrefix.startsWith("2") ? "2 door" : "1 door";
            const formattedW = count === "2 door" ? `${W}/${W}` : W;
            return `${count} - ${H} x ${formattedW} x ${D}`;
        }
    }

    // ✅ Corner with slash (e.g. 900/900W)
    if (cleanLabel.includes("/") && doorPrefix.includes("door")) {
        const match = cleanLabel.match(/([\d/]+)W\s*x\s*(\d+)H\s*x\s*(\d+)D/i);
        if (match) {
            const W = match[1];
            const H = match[2];
            const D = match[3];
            return `${doorPrefix} - ${H} x ${W} x ${D}`;
        }
    }

    // ✅ Panel & End Panels
    if (
        cleanLabel.toLowerCase().includes("panel") ||
        cleanLabel.toLowerCase().includes("end")
    ) {
        const match = cleanLabel.match(/\(?(\d+)\s*x\s*(\d+)\s*x\s*(\d+)\)?/);
        if (match) {
            const H = match[1];
            const W = match[2];
            const D = match[3];
            return `Panel - ${H} x ${W} x ${D}`;
        }
    }

    const dimensions = `${item.H} x ${item.W} x ${item.D}`;

    // ✅ Rangehood
    if (item.type === "Rangehood" || item.type === "Rangehood-Open") {
        return `Rangehood - ${dimensions}`;
    }

    // ✅ Oven
    if (item.type === "Oven") {
        return `Oven - ${dimensions}`;
    }

    // ✅ Drawer & door combo
    if (type === "floor" && doorPrefix.includes("1/1")) {
        return `1/1 drawer/door - ${dimensions}`;
    }

    // ✅ Drawer fallback
    if (cleanLabel.toLowerCase().includes("drawer")) {
        return doorPrefix.replace("drawers", "drawer") + " - " + dimensions;
    }

    // ✅ Pantry (non-corner)
    if (cleanLabel.toLowerCase().includes("pantry")) {
        return doorPrefix.replace(/pantry/i, "").trim() + " - " + dimensions;
    }

    // ✅ Fallback
    return `${doorPrefix} - ${dimensions}`;
}



//update price
function updateCabinetListDisplay() {
  const tbody = document.querySelector("#cabinetSummary tbody");
  tbody.innerHTML = "";

  const grouped = { WALL: [], FLOOR: [] };
  let total = 0;

  // 1. 统计各类数量
  const groupedCabinets = {};

  cabinetsAdded.forEach(cab => {
    const key = `${cab.type}|${cab.subType}|${cab.label}|${cab.priceKey}`;
    if (!groupedCabinets[key]) {
      groupedCabinets[key] = { ...cab, quantity: 0 };
    }
    groupedCabinets[key].quantity++;
  });

  // 2. 分类整理并加入价格信息
  Object.values(groupedCabinets).forEach(cab => {
    let unitPrice = cabinetPrices[cab.priceKey];
    let unitDisplay, subtotalDisplay;

    if (cabinetPrices.hasOwnProperty(cab.priceKey)) {
        unitPrice = cabinetPrices[cab.priceKey];

        if (cab.priceKey.startsWith("Panel")) {
            unitDisplay = `<span style="color:green;">Included</span>`;
            subtotalDisplay = `$0`;
        } else {
            unitDisplay = `$${unitPrice}`;
            subtotalDisplay = `$${unitPrice * cab.quantity}`;
        }

        total += unitPrice * cab.quantity;
        } else {
        unitPrice = 0;
        unitDisplay = `<span style="color:red;">N/A</span>`;
        subtotalDisplay = `<span style="color:red;">--</span>`;
        console.warn(`Missing price for: ${cab.priceKey}`);
    }


    grouped[cab.type.toUpperCase()].push({
      name: cab.subType,
      label: cab.label,
      quantity: cab.quantity,
      unitDisplay,
      subtotalDisplay
    });
  });

  // 3. 渲染 WALL 和 FLOOR 分组
  ["WALL", "FLOOR"].forEach(type => {
    const groupRow = document.createElement("tr");
    groupRow.innerHTML = `<td colspan="5" style="background:#ddd; font-weight:bold;">${type}</td>`;
    tbody.appendChild(groupRow);

    grouped[type].forEach(row => {
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td>${row.name}</td>
        <td>${row.label}</td>
        <td>${row.quantity}</td>
        <td>${row.unitDisplay}</td>
        <td>${row.subtotalDisplay}</td>
      `;
      tr.style.height = "42px";
      tr.style.borderBottom = "8px solid transparent";
      tbody.appendChild(tr);
    });
  });

  document.getElementById("totalPrice").innerText = `Total: $${total}`;
}


//为所有相连的橱柜生成统一的台面。
function generateUnifiedBenchtop() {
    svg.selectAll("rect.benchtop").remove();

  const newThicknessMM = parseInt(document.getElementById("benchtopThickness").value) || 20;
  const newHeight = newThicknessMM * scaleFactor;
  const overhang = 0 * scaleFactor;

  const pantryRects = [];
  const floorRects = [];

  svg.selectAll("g.cabinet").each(function () {
    const group = d3.select(this);
    const isPanel = group.attr("data-label") === "End Panels";
    const rect = group.select("rect");
    if (rect.empty()) return;

    const x = +rect.attr("x");
    const y = +rect.attr("y");
    const width = +rect.attr("width");
    const height = +rect.attr("height");
    const heightMM = height / scaleFactor;
    const isFloor = y > svgHeight / 2;
    const label = group.attr("data-label")?.toLowerCase() || "";

    if (!isPanel && isFloor) {
      if (heightMM >= 900 || label.includes("pantry")) {
        pantryRects.push({ left: x, right: x + width });
      } else {
        floorRects.push({ x, y, width });
      }
    }
  });

  // 排序 floor cabinet，确保首尾判断准确
  floorRects.sort((a, b) => a.x - b.x);

  floorRects.forEach((floor, index) => {
    const floorLeft = floor.x;
    const floorRight = floor.x + floor.width;

    const isFirst = index === 0;
    const isLast = index === floorRects.length - 1;

    let leftOverhang = isFirst ? overhang : 0;
    let rightOverhang = isLast ? overhang : 0;

    // 若该 cabinet 左边或右边贴着 pantry，则取消对应 overhang
    pantryRects.forEach(pantry => {
      if (Math.abs(floorLeft - pantry.right) < 1) {
        leftOverhang = 0;
      }
      if (Math.abs(floorRight - pantry.left) < 1) {
        rightOverhang = 0;
      }
    });

    svg.append("rect")
      .attr("class", "benchtop")
      .attr("x", floor.x - leftOverhang)
      .attr("y", floor.y - newHeight)
      .attr("width", floor.width + leftOverhang + rightOverhang)
      .attr("height", newHeight)
      .attr("fill", "black");
  });
}


document.getElementById("benchtopThickness").addEventListener("change", generateUnifiedBenchtop);
//	更新踢脚板的显示或高度
// function updateKickboard() {
//     // 1. 删除所有旧的 kickboard
//     svg.selectAll("rect.kickboard").remove();

//     // 2. 筛选所有 floor 类型的橱柜（不含 panel 和 oven）
//     const floorCabinets = svg.selectAll("g.cabinet")
//         .filter(function () {
//             const g = d3.select(this);
//             const isPanel = g.attr("data-label") === "End Panels";
//             const isOven = g.attr("data-label") === "Oven";
//             const isWall = +g.select("rect").attr("y") === 0; // 判断是否 wall cabinet
//             return !isPanel && !isOven && !isWall;
//         });

//     // 3. 为每个 floor cabinet 单独绘制 kickboard（也可以合并优化）
//     floorCabinets.each(function () {
//         const g = d3.select(this);
//         const rect = g.select("rect");
//         const x = +rect.attr("x");
//         const width = +rect.attr("width");

//         svg.append("rect")
//             .attr("class", "kickboard")
//             .attr("x", x)
//             .attr("y", svgHeight - kickboardHeightMM * scaleFactor)
//             .attr("width", width)
//             .attr("height", kickboardHeightMM * scaleFactor)
//             .attr("fill", "black");
//     });
// }

function updateKickboard() {
    // 1. 删除所有旧的 kickboard
    svg.selectAll("rect.kickboard").remove();

    // 2. 严格筛选 floor 类型的 cabinet（使用 data-position 判断更稳妥）
    const floorCabinets = svg.selectAll("g.cabinet")
        .filter(function () {
            const g = d3.select(this);
            const position = g.attr("data-position");
            const isPanel = g.attr("data-label") === "End Panels";
            const isOven = g.attr("data-label") === "Oven";
            return position === "floor" && !isPanel && !isOven;
        });

    // 3. 分别为每个 floor cabinet 绘制踢脚板
    floorCabinets.each(function () {
        const g = d3.select(this);
        const rect = g.select("rect");
        const x = +rect.attr("x");
        const width = +rect.attr("width");

        drawKickboard(g, x, width);
    });
}


//更新所有橱柜的偏移量
function updateOffsetForAll() {
    const offsetInput = document.getElementById("cabinetOffsetInput");
    const offsetMM = parseInt(offsetInput.value) || 0;
    const offset = offsetMM * scaleFactor;

    // 获取当前最左边的 cabinet 起点
    const minX = getMinXofCabinets();
    const shiftX = offset - minX;

    // 提前判断是否会超出画布右侧
    let willOverflow = false;
    d3.selectAll("g.cabinet rect").each(function () {
        const rect = d3.select(this);
        const x = +rect.attr("x");
        const width = +rect.attr("width");

        const newRight = x + shiftX + width;
        if (newRight > svgWidth) {
            willOverflow = true;
        }
    });

    if (willOverflow) {
        showModal("❌ Canvas is full. Cannot apply left offset.");
        return;
    }

    // 最大 offset 限制（冗余但可保留）
    if (offset > svgWidth - 100) {
        showModal(`❌ Offset too large. Max allowed is ${(svgWidth - 100) / scaleFactor} mm`);
        return;
    }

    // 执行位移
    d3.selectAll("g.cabinet").each(function () {
        const g = d3.select(this);

        g.selectAll("rect, text, line").each(function () {
            const el = d3.select(this);
            if (el.attr("x")) el.attr("x", +el.attr("x") + shiftX);
            if (el.attr("x1")) el.attr("x1", +el.attr("x1") + shiftX);
            if (el.attr("x2")) el.attr("x2", +el.attr("x2") + shiftX);
        });

        g.selectAll("polygon").each(function () {
            const poly = d3.select(this);
            const points = poly.attr("points").trim().split(" ").map(pt => {
                const [px, py] = pt.split(",").map(Number);
                return [px + shiftX, py];
            });
            poly.attr("points", points.map(p => p.join(",")).join(" "));
        });
    });

    updateKickboard();
    updateDeleteBtns();
    generateUnifiedBenchtop();
}



//export
document.getElementById("exportBtn").addEventListener("click", function () {
  const svgElement = document.querySelector("#drawing svg");
  const svgClone = svgElement.cloneNode(true);
  svgClone.querySelectorAll(".delete-btn").forEach(el => el.remove());

  const tableElement = document.querySelector("#cabinetSummary");
  const tableClone = tableElement.cloneNode(true);

  const originalWidth = svgElement.width.baseVal.value;
  const originalHeight = svgElement.height.baseVal.value;
  const paddingSide = 40;
  const paddingTop = 80;
  const paddingBetween = 100;
  const rowHeight = 35;
  const titleHeight = 60;
  const columnWidths = [200, 340, 80, 120, 120]; // ✅ 更合理的列宽配置

  // ✅ 获取行数动态估算价格区块高度
  const tableRows = tableClone.querySelectorAll("tr");
  const tableHeight = tableRows.length * rowHeight + 60; // +60 为 "Total" 和额外空隙
  const totalWidth = originalWidth + paddingSide * 2;
  const totalHeight = paddingTop + originalHeight + paddingBetween + titleHeight + tableHeight;

  const exportSvg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  exportSvg.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  exportSvg.setAttribute("width", totalWidth);
  exportSvg.setAttribute("height", totalHeight);

  // ✅ 画布标题
  const titleText = document.createElementNS("http://www.w3.org/2000/svg", "text");
  titleText.setAttribute("x", totalWidth / 2);
  titleText.setAttribute("y", 40);
  titleText.setAttribute("text-anchor", "middle");
  titleText.setAttribute("font-size", "28px");
  titleText.setAttribute("font-family", "Arial");
  titleText.setAttribute("font-weight", "bold");
  titleText.setAttribute("fill", "#333");
  titleText.textContent = "Your Kitchen Design";
  exportSvg.appendChild(titleText);

  // ✅ 边框
  const canvasBorder = document.createElementNS("http://www.w3.org/2000/svg", "rect");
  canvasBorder.setAttribute("x", paddingSide);
  canvasBorder.setAttribute("y", paddingTop);
  canvasBorder.setAttribute("width", originalWidth);
  canvasBorder.setAttribute("height", originalHeight);
  canvasBorder.setAttribute("fill", "none");
  canvasBorder.setAttribute("stroke", "#999");
  canvasBorder.setAttribute("stroke-width", "2");
  exportSvg.appendChild(canvasBorder);

  // ✅ 插入 SVG 主体
  const importedSvg = document.importNode(svgClone, true);
  const canvasGroup = document.createElementNS("http://www.w3.org/2000/svg", "g");
  canvasGroup.setAttribute("transform", `translate(${paddingSide}, ${paddingTop})`);
  canvasGroup.appendChild(importedSvg);
  exportSvg.appendChild(canvasGroup);

  // ✅ 添加价格表区标题
  const priceTitle = document.createElementNS("http://www.w3.org/2000/svg", "text");
  priceTitle.setAttribute("x", totalWidth / 2);
  priceTitle.setAttribute("y", paddingTop + originalHeight + paddingBetween + 30);
  priceTitle.setAttribute("text-anchor", "middle");
  priceTitle.setAttribute("font-size", "20px");
  priceTitle.setAttribute("font-family", "Arial");
  priceTitle.setAttribute("font-weight", "bold");
  priceTitle.setAttribute("fill", "#000");
  priceTitle.textContent = "Your Price Detail";
  exportSvg.appendChild(priceTitle);

  // ✅ 构建价格表
  const tableGroup = document.createElementNS("http://www.w3.org/2000/svg", "g");
  let currentY = paddingTop + originalHeight + paddingBetween + titleHeight;
  tableRows.forEach((row) => {
    const cells = row.querySelectorAll("td, th");
    let currentX = paddingSide;
    cells.forEach((cell, i) => {
        const content = cell.textContent.trim();
        const text = document.createElementNS("http://www.w3.org/2000/svg", "text");

        text.setAttribute("x", currentX);
        text.setAttribute("y", currentY);
        text.setAttribute("font-size", "14px");
        text.setAttribute("font-family", "Arial");
        text.setAttribute("fill", "#000");
        text.textContent = content;

        // ✅ 加粗 "WALL", "FLOOR" 或任何全大写（不含空格）关键词
        if (/^[A-Z\s]{3,}$/.test(content) && cells.length === 1) {
            text.setAttribute("font-weight", "bold");
        }

        tableGroup.appendChild(text);
        currentX += columnWidths[i] || 150;
    });

    currentY += rowHeight;
  });

  // ✅ 添加总价
  const totalText = document.getElementById("totalPrice").innerText || "Total: $0";
  const totalTextElem = document.createElementNS("http://www.w3.org/2000/svg", "text");
  totalTextElem.setAttribute("x", paddingSide);
  totalTextElem.setAttribute("y", currentY + 10);
  totalTextElem.setAttribute("font-size", "16px");
  totalTextElem.setAttribute("font-family", "Arial");
  totalTextElem.setAttribute("font-weight", "bold");
  totalTextElem.setAttribute("fill", "#000");
  totalTextElem.textContent = totalText;
  tableGroup.appendChild(totalTextElem);

  exportSvg.appendChild(tableGroup);

  // ✅ 导出 SVG
  const serializer = new XMLSerializer();
  const svgString = serializer.serializeToString(exportSvg);
  const blob = new Blob([svgString], { type: "image/svg+xml;charset=utf-8" });
  const url = URL.createObjectURL(blob);

  const link = document.createElement("a");
  link.href = url;
  link.download = "kitchen_layout.svg";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
});

// JSON file as local dataset
function exportPlan() {
    const now = new Date();
  
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    const hours = String(now.getHours()).padStart(2, '0');
    const minutes = String(now.getMinutes()).padStart(2, '0');
  
    const timestamp = `${year}-${month}-${day}_${hours}-${minutes}`;
    let filename = prompt("Please name your file", `savedPlan_${timestamp}`);
    if (!filename) {
      return; 
    }
  
    if (!filename.endsWith(".json")) {
      filename += ".json";
    }
  
    const data = [];
    d3.selectAll("g.cabinet").each(function () {
      const g = d3.select(this);
      const type = g.select("rect").attr("y") < svgHeight / 2 ? "WALL" : "FLOOR";
      const label = g.attr("data-label");
      const match = cabinetsAdded.find(c => c.label === label);
      const subType = match ? match.subType : null;
      if (!subType) return;
  
      const style = g.attr("data-style") || styleSelect.value;
      const color = g.attr("data-color") || colorPicker.value;
  
      data.push({
        type,
        subType,
        label,
        style,
        color
      });
    });
  
    const json = JSON.stringify(data, null, 2);
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }
    
    document.getElementById("importPlanInput").addEventListener("change", function(e) {
      const file = e.target.files[0];
      if (!file) return;
    
      const reader = new FileReader();
      reader.onload = function(evt) {
        try {
          const plan = JSON.parse(evt.target.result); 
          loadSavedPlan(plan); 
        } catch (err) {
          alert("Load failed. Please check the file format.");
        }
      };
      reader.readAsText(file); 
    });
    
  
  function loadSavedPlan(planArray) {
    resetKitchen();

    let delay = 0;

    planArray.forEach(entry => {
      const { type, subType, label } = entry;
      const typeKey = type.toLowerCase();
      const subList = cabinetData[typeKey]?.[subType];

      if (!subList) return;

      const matchedIndex = subList.findIndex(item => item.label === label);
      if (matchedIndex === -1) return;

      setTimeout(() => {
        styleSelect.value = entry.style || "slab";
        colorPicker.value = entry.color || "#cccccc";
        styleSelect.dispatchEvent(new Event("change"));
        colorPicker.dispatchEvent(new Event("change"));

        typeSelect.value = "";
        typeSelect.value = typeKey;
        typeSelect.dispatchEvent(new Event("change"));
        setTimeout(() => {
          subSelect.value = subType;
          subSelect.dispatchEvent(new Event("change"));

          setTimeout(() => {
            sizeSelect.value = matchedIndex;
            generateCabinet();
          }, 100);
        }, 100);
      }, delay);

      delay += 300;
    });
  }



function getMinXofCabinets() {
    let minX = Infinity;
    d3.selectAll("g.cabinet rect").each(function () {
        const x = parseFloat(d3.select(this).attr("x"));
        if (x < minX) minX = x;
    });
    return minX === Infinity ? 0 : minX;
}

function showModal(message) {
  const modal = document.getElementById("customModal");
  const messageElement = document.getElementById("modalMessage");
  const okBtn = document.getElementById("modalOkBtn");

  if (!modal || !messageElement || !okBtn) return;

  messageElement.textContent = message;
  modal.style.display = "flex";

  okBtn.onclick = () => {
    modal.style.display = "none";
  };
}
  


  
window.onload = function () {
    updateDeleteBtns();
  }
  
function promptCornerPosition() {
  return new Promise((resolve) => {
    const modal = document.getElementById("cornerPositionModal");
    modal.style.display = "block";

    const leftBtn = document.getElementById("placeLeftBtn");
    const rightBtn = document.getElementById("placeRightBtn");
    const cancelBtn = document.getElementById("cancelCornerBtn");

    const cleanup = () => {
      modal.style.display = "none";
      leftBtn.removeEventListener("click", onLeft);
      rightBtn.removeEventListener("click", onRight);
      cancelBtn.removeEventListener("click", onCancel);
    };

    const onLeft = () => {
      cleanup();
      resolve("left");
    };

    const onRight = () => {
      cleanup();
      resolve("right");
    };

    const onCancel = () => {
      cleanup();
      resolve(null);
    };

    leftBtn.addEventListener("click", onLeft);
    rightBtn.addEventListener("click", onRight);
    cancelBtn.addEventListener("click", onCancel);
  });
}


function alignWallCabinetsWithPantryTop() {
    const svgEl = d3.select("svg");
    const pantryRects = svg.selectAll("g.cabinet rect")
        .filter(function () {
            const label = d3.select(this.parentNode).attr("data-label") || "";
            return label.toLowerCase().includes("pantry");
        });

    if (pantryRects.empty()) {
        showModal("❌ No gap found.");
        return;
    }

    const pantryTop = d3.min(pantryRects.nodes(), rect => +rect.getAttribute("y"));
    if (pantryTop <= 1) {
        showModal("✅ Pantry already aligned to top.");
        return;
    }

    // ✅ 对所有 wall cabinet 做完整 group 下移（不只是主 rect）
    svg.selectAll("g.cabinet").each(function () {
        const g = d3.select(this);
        const rect = g.select("rect");
        if (!rect.node()) return;

        const y = +rect.attr("y");
        const isWall = y === 0;

        if (isWall) {
            g.selectAll("*").each(function () {
                const el = d3.select(this);
                const tag = el.node().tagName;

                // 移动 y 属性（适用于 rect、text、line、polygon）
                if (tag === "rect" || tag === "text") {
                    const oldY = +el.attr("y") || 0;
                    el.attr("y", oldY + pantryTop);
                } else if (tag === "line") {
                    el.attr("y1", +el.attr("y1") + pantryTop);
                    el.attr("y2", +el.attr("y2") + pantryTop);
                } else if (tag === "polygon") {
                    const newPoints = el.attr("points").split(" ").map(p => {
                        const [x, y] = p.split(",").map(Number);
                        return `${x},${y + pantryTop}`;
                    }).join(" ");
                    el.attr("points", newPoints);
                }
            });
        }
    });

    showModal(`✅ Wall cabinets shifted down by ${pantryTop.toFixed(1)}px.`);
    window.lastPantryTopGap = pantryTop;  // ✅ 记录这个偏移量

}


// function resetWallCabinetsToTop() {
//     const svg = d3.select("svg");
//     const gap = window.lastPantryTopGap || 0;
//     if (gap <= 0) {
//         showModal("🔁 Nothing to reset. No previous offset recorded.");
//         return;
//     }

//     svg.selectAll("g.cabinet").each(function () {
//         const g = d3.select(this);
//         const rect = g.select("rect");
//         if (!rect.node()) return;

//         const label = g.attr("data-label")?.toLowerCase() || "";
//         const isPantry = label.includes("pantry");
//         const isOven = g.attr("data-oven") === "true";
//         const isFloor = +rect.attr("y") > 0 && !g.attr("data-rangehood"); // 假设 floor cabinet y > 0 且不是 rangehood

//         // ✅ 满足条件：wall 或 rangehood 才能移动
//         if (!isPantry && !isOven && !isFloor) {
//             g.selectAll("*").each(function () {
//                 const el = d3.select(this);
//                 const tag = el.node().tagName;

//                 if (tag === "rect" || tag === "text") {
//                     el.attr("y", (+el.attr("y") || 0) - gap);
//                 } else if (tag === "line") {
//                     el.attr("y1", +el.attr("y1") - gap);
//                     el.attr("y2", +el.attr("y2") - gap);
//                 } else if (tag === "polygon") {
//                     const points = el.attr("points").split(" ").map(p => {
//                         const [x, y] = p.split(",").map(Number);
//                         return `${x},${y - gap}`;
//                     }).join(" ");
//                     el.attr("points", points);
//                 }
//             });
//         }
//     });

//     showModal(`🔼 Wall cabinets restored upward by ${gap.toFixed(1)}px.`);
//     window.lastPantryTopGap = 0;
// }

function resetWallCabinetsToTop() {
    const svg = d3.select("svg");
    const gap = window.lastPantryTopGap || 0;
    if (gap <= 0) {
        showModal("🔁 Nothing to reset. No previous offset recorded.");
        return;
    }

    svg.selectAll("g.cabinet").each(function () {
        const g = d3.select(this);
        const rect = g.select("rect");
        if (!rect.node()) return;

        const position = g.attr("data-position") || "";
        const label = g.attr("data-label")?.toLowerCase() || "";
        const isPantry = label.includes("pantry");
        const isOven = g.attr("data-oven") === "true";
        const isWall = position === "wall";
        const isRangehood = position === "rangehood";

        if ((isWall || isRangehood) && !isPantry && !isOven) {
            g.selectAll("*").each(function () {
                const el = d3.select(this);
                const tag = el.node().tagName;

                try {
                    if (tag === "rect" || tag === "text") {
                        el.attr("y", (+el.attr("y") || 0) - gap);
                    } else if (tag === "line") {
                        el.attr("y1", +el.attr("y1") - gap);
                        el.attr("y2", +el.attr("y2") - gap);
                    } else if (tag === "polygon") {
                        const points = el.attr("points").split(" ").map(p => {
                            const [x, y] = p.split(",").map(Number);
                            return `${x},${y - gap}`;
                        }).join(" ");
                        el.attr("points", points);
                    }
                } catch (e) {
                    console.warn("⚠️ Skipping element due to error:", e);
                }
            });
        }
    });

    showModal(`🔼 Wall cabinets restored upward by ${gap.toFixed(1)}px.`);
    window.lastPantryTopGap = 0;
}

