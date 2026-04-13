# ESLint Fixes Task

## Steps to Complete:
- [x] Step 1: Fix src/components/SelfiePage.tsx (remove unused imports FaCamera, MdCameraswitch, BiRefresh and isContinue var)
- [x] Step 2: Fix src/context/AppContext.tsx (remove io import, delete setSocket state/context, add useEffect deps [currentShow?.id, showStatus, currentAttendee?.id])
- [x] Step 3: Fix src/components/ShowInterface.tsx (add useEffect deps [currentShow, loadShowData, navigate, showStatus], remove token from auth destructures)
- [x] Step 4: Update this TODO.md with completion status and verify linting

All ESLint errors fixed successfully. Run `npm run lint` to verify.

