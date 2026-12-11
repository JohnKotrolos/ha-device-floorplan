const { expect } = require("chai");
const { dfRoomIcon } = require("../../src/shared/room-icon.js");

const roomExamples = [
  ["Kitchen", "mdi:silverware-fork-knife"],
  ["bathroom", "mdi:shower"],
  ["toilet", "mdi:toilet"],
  ["σαλόνι", "mdi:sofa"],
  ["bedroom", "mdi:bed"],
  ["Eingang", "mdi:door"],
  ["balcony", "mdi:balcony"],
  ["parking", "mdi:garage"],
  ["büro", "mdi:desk"],
  ["Waschraum", "mdi:washing-machine"],
  ["Garten", "mdi:flower"],
  ["Keller", "mdi:archive"],
];

describe("dfRoomIcon", () => {
  for (const [roomName, expectedIcon] of roomExamples) {
    it(`maps ${roomName} to ${expectedIcon}`, () => {
      expect(dfRoomIcon(roomName)).to.equal(expectedIcon);
    });
  }

  it("matches room names without regard to case", () => {
    expect(dfRoomIcon("KITCHEN")).to.equal("mdi:silverware-fork-knife");
  });

  it("returns the default icon for an unrecognized room", () => {
    expect(dfRoomIcon("guest area")).to.equal("mdi:floor-plan");
  });

  it("returns the default icon for empty or missing names", () => {
    expect(dfRoomIcon("")).to.equal("mdi:floor-plan");
    expect(dfRoomIcon(null)).to.equal("mdi:floor-plan");
    expect(dfRoomIcon(undefined)).to.equal("mdi:floor-plan");
  });
});
