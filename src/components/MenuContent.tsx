import { collectionQueryKeys } from '@/constants';
import { retrieveCollections } from '@/utils';
import { usePrevious, useTypesenseClient } from '@/hooks';
import { useTypesenseVersion } from '@/hooks/useTypesenseVersion';
import {
  AddRounded,
  AutoFixHighRounded,
  CompareArrowsRounded,
  DatasetRounded,
  DownloadRounded,
  ExpandLessRounded,
  ExpandMoreRounded,
  FrontHandRounded,
  GitHub,
  HelpRounded,
  HomeRounded,
  InsightsRounded,
  KeyRounded,
  LeakAddRounded,
  OpenInNewRounded,
  SearchRounded,
  SettingsInputSvideoRounded,
  SettingsRounded,
  SpellcheckRounded,
  TroubleshootRounded,
} from '@mui/icons-material';
import {
  Collapse,
  MenuItem,
  Select,
  type SelectChangeEvent,
} from '@mui/material';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import type { ListItemButtonProps } from '@mui/material/ListItemButton';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import Stack from '@mui/material/Stack';
import { useSuspenseQuery } from '@tanstack/react-query';
import type { LinkComponent, LinkProps } from '@tanstack/react-router';
import {
  createLink,
  useLocation,
  useMatches,
  useMatchRoute,
  useNavigate,
} from '@tanstack/react-router';
import type { ReactNode } from 'react';
import {
  forwardRef,
  Fragment,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from 'react';
// import type { CollectionSchema } from 'typesense/lib/Typesense/Collection';

// TODO: clean up syncing collectionId between select/context/url
// TODO: fix collection select not updating on $collectionId change

interface MainListItem {
  text: string;
  icon: ReactNode;
  route: LinkProps; // LinkProps['to'];
  disabled?: boolean;
  children?: Omit<MainListItem, 'children'>[];
  hide?: boolean;
}

const secondaryListItems = [
  {
    text: 'Settings',
    route: { to: '/server' }, // TODO: settings page ??
    icon: <SettingsRounded fontSize='small' />,
  },
  {
    text: 'Feedback',
    route: {
      to: 'https://github.com/scarlson1/typesense-dashboard/issues' as LinkProps['to'],
      target: '_blank',
      rel: 'noopener noreferrer',
    }, // TODO: feedback page (link to github for now ??)
    icon: <HelpRounded fontSize='small' />,
    textEndIcon: <OpenInNewRounded fontSize='inherit' sx={{ ml: 0.25 }} />,
  },
  {
    text: 'Github',
    route: {
      to: 'https://github.com/scarlson1/typesense-dashboard' as LinkProps['to'],
      target: '_blank',
      rel: 'noopener noreferrer',
    },
    icon: <GitHub fontSize='small' />,
    textEndIcon: <OpenInNewRounded fontSize='inherit' sx={{ ml: 0.25 }} />,
  },
];

// https://tanstack.com/router/latest/docs/framework/react/guide/custom-link#mui-example
// interface MUIListItemButtonProps extends Omit<ListItemButtonProps, 'href'> {
//   // Add any additional props you want to pass to the button
// }
type MUIListItemButtonProps = Omit<ListItemButtonProps, 'href'>;

const RouterListItemButtonComponent = forwardRef<
  HTMLAnchorElement,
  MUIListItemButtonProps
>((props, ref) => {
  return <ListItemButton component={'a'} ref={ref} {...props} />;
});
const CreatedLinkComponent = createLink(RouterListItemButtonComponent);

export const RouterListItemButton: LinkComponent<
  typeof RouterListItemButtonComponent
> = (props) => {
  return <CreatedLinkComponent preload={'intent'} {...props} />;
};

export function MenuContent() {
  const matchRoute = useMatchRoute();
  const matches = useMatches();
  const navigate = useNavigate();
  const location = useLocation();
  const { is30Plus } = useTypesenseVersion();
  const [open, setOpen] = useState<string | null>('Collections');

  const [typesense, clusterId] = useTypesenseClient();

  const { data: collections } = useSuspenseQuery({
    queryKey: collectionQueryKeys.all(clusterId),
    queryFn: () => retrieveCollections(typesense),
  });

  const getParamCollectionId = useCallback(() => {
    const match = matches.find((m) => m.fullPath.includes('$collectionId'));

    if (match && 'collectionId' in match.params)
      return (match.params as { collectionId?: string }).collectionId;

    return undefined;
  }, [matches]);

  // better to pull up selected collection to context provider ??
  const [selectedCollection, setSelectedCollection] = useState<string>(() => {
    const colId = getParamCollectionId();
    if (colId && collections?.map((c) => c.name).includes(colId)) {
      return colId;
    }
    return Boolean(collections.length) ? collections[0].name : '';
  });

  // navigate to current page with updated collection ID on select change
  const prevCollection = usePrevious(selectedCollection);
  useEffect(() => {
    // only navigate if current path includes collectionId param
    const match = matches.find((m) => m.fullPath.includes('$collectionId'));

    if (
      selectedCollection &&
      prevCollection !== null &&
      selectedCollection !== prevCollection &&
      match?.fullPath && // @ts-expect-error match type
      match?.params?.collectionId !== selectedCollection
    ) {
      navigate({
        // @ts-expect-error TODO: fix type
        to: match.fullPath,
        params: { collectionId: selectedCollection },
      });
    }
  }, [navigate, prevCollection, matches, selectedCollection]);

  // update selected collection when clusterId changes
  const prevClusterId = usePrevious(clusterId);
  useEffect(() => {
    if (clusterId !== prevClusterId && prevClusterId) {
      const colId = getParamCollectionId();
      if (colId && collections?.map((c) => c.name).includes(colId)) {
        setSelectedCollection(colId);
      } else {
        setSelectedCollection(
          Boolean(collections.length) ? collections[0].name : '',
        );
      }
    }
  }, [collections, clusterId, prevClusterId, getParamCollectionId]);

  const mainListItems = useMemo<MainListItem[]>(() => {
    const collectionChildren = [
      {
        text: 'Search',
        icon: <SearchRounded fontSize='small' />,
        route: selectedCollection
          ? {
              to: `/collections/$collectionId/documents/search` as LinkProps['to'],
              params: { collectionId: selectedCollection },
            }
          : { to: location.pathname as LinkProps['to'] },
        disabled: !Boolean(selectedCollection),
      },
      {
        text: 'Add Documents',
        icon: <AddRounded fontSize='small' />,
        route: selectedCollection
          ? {
              to: '/collections/$collectionId/documents/new' as LinkProps['to'],
              params: { collectionId: selectedCollection },
            }
          : { to: location.pathname as LinkProps['to'] },
        disabled: !Boolean(selectedCollection),
      },
      {
        text: 'Export Documents',
        icon: <DownloadRounded fontSize='small' />,
        route: selectedCollection
          ? {
              to: '/collections/$collectionId/documents/export' as LinkProps['to'],
              params: { collectionId: selectedCollection },
            }
          : { to: location.pathname as LinkProps['to'] },
        disabled: !Boolean(selectedCollection),
      },
      {
        text: 'Curation',
        icon: <AutoFixHighRounded fontSize='small' />,
        route: selectedCollection
          ? {
              to: '/collections/$collectionId/curation' as LinkProps['to'],
              params: { collectionId: selectedCollection },
            }
          : { to: location.pathname as LinkProps['to'] },
        disabled: !Boolean(selectedCollection),
        hide: is30Plus,
      },
      {
        text: 'Synonyms',
        icon: <LeakAddRounded fontSize='small' />,
        route: selectedCollection
          ? {
              to: '/collections/$collectionId/synonyms' as LinkProps['to'],
              params: { collectionId: selectedCollection },
            }
          : { to: location.pathname as LinkProps['to'] },
        disabled: !Boolean(selectedCollection),
        hide: is30Plus,
      },
      {
        text: 'Collection Settings',
        icon: <SettingsRounded fontSize='small' />,
        route: selectedCollection
          ? {
              to: '/collections/$collectionId/config' as LinkProps['to'],
              params: { collectionId: selectedCollection },
            }
          : { to: location.pathname as LinkProps['to'] },
        disabled: !Boolean(selectedCollection),
      },
    ].filter((m) => !Boolean(m.hide));

    return [
      {
        text: 'Home',
        icon: <HomeRounded />,
        route: { to: '/' as LinkProps['to'] },
      },
      {
        text: 'Collections',
        icon: <DatasetRounded fontSize='small' />,
        route: { to: '/collections' as LinkProps['to'] },
        children: collectionChildren,
      },
      {
        text: 'Aliases',
        icon: <CompareArrowsRounded fontSize='small' />,
        route: { to: '/alias' as LinkProps['to'] },
      },
      {
        text: 'API Keys',
        icon: <KeyRounded fontSize='small' />,
        route: { to: '/keys' as LinkProps['to'] },
      },
      {
        text: 'Analytics Rules',
        icon: <InsightsRounded fontSize='small' />,
        route: { to: '/analytics' as LinkProps['to'] },
      },
      {
        text: 'Presets',
        icon: <TroubleshootRounded fontSize='small' />,
        route: { to: '/presets' as LinkProps['to'] },
      },

      {
        text: 'Stopwords',
        icon: <FrontHandRounded fontSize='small' />,
        route: { to: '/stopwords' as LinkProps['to'] },
      },
      {
        text: 'Stemming',
        icon: <SpellcheckRounded fontSize='small' />,
        route: { to: '/stemming' as LinkProps['to'] },
      },
      {
        text: 'Curation',
        icon: <AutoFixHighRounded fontSize='small' />,
        route: { to: '/curation' as LinkProps['to'] },
        hide: !is30Plus,
      },
      {
        text: 'Synonyms',
        icon: <LeakAddRounded fontSize='small' />,
        route: { to: '/synonyms' as LinkProps['to'] },
        hide: !is30Plus,
      },
      {
        text: 'Cluster Config',
        icon: <SettingsInputSvideoRounded fontSize='small' />,
        route: { to: '/server' as LinkProps['to'] },
      },
      // { text: 'Stop Words', icon: <AssessmentRounded />, route: '/stop-words' },
    ].filter((m) => !Boolean(m.hide));
  }, [selectedCollection, location.pathname, is30Plus]);

  const handleOpen = useCallback(
    (id: string) => {
      setOpen(open === id ? null : id);
    },
    [open],
  );

  const handleChange = useCallback((event: SelectChangeEvent) => {
    setSelectedCollection(event.target.value);
  }, []);

  return (
    <Stack sx={{ flexGrow: 1, p: 1, justifyContent: 'space-between' }}>
      <List dense>
        {mainListItems.map((item, i) => (
          <Fragment key={i}>
            <ListItem disablePadding sx={{ display: 'block' }}>
              <RouterListItemButton
                to={item.route.to}
                selected={Boolean(matchRoute({ to: item.route.to }))}
                disabled={item.disabled}
              >
                <ListItemIcon sx={{ minWidth: 36 }}>{item.icon}</ListItemIcon>
                <ListItemText primary={item.text} />
                {Boolean(item.children?.length) ? (
                  open === item.text ? (
                    <ExpandLessRounded
                      onClick={(e) => {
                        e.stopPropagation();
                        e.preventDefault();
                        handleOpen(`${item.text}`);
                      }}
                    />
                  ) : (
                    <ExpandMoreRounded
                      onClick={(e) => {
                        e.stopPropagation();
                        e.preventDefault();
                        handleOpen(`${item.text}`);
                      }}
                    />
                  )
                ) : null}
              </RouterListItemButton>
            </ListItem>
            {item.text === 'Collections' && Boolean(collections.length) ? (
              <Select
                value={selectedCollection}
                onChange={handleChange}
                fullWidth
                size='small'
                sx={{ my: 1 }}
              >
                <MenuItem value={''}>{'--'}</MenuItem>
                {collections?.map((c) => (
                  <MenuItem value={c.name}>{c.name}</MenuItem>
                ))}
              </Select>
            ) : null}
            {item.children
              ? item.children.map((child, j) => (
                  <Collapse
                    in={open === `${item.text}`}
                    timeout='auto'
                    unmountOnExit
                    key={`${item.text}-${child.text}-${i}-${j}`}
                  >
                    <ListItem disablePadding sx={{ display: 'block' }}>
                      <RouterListItemButton
                        from={child.route.from}
                        to={child.route.to}
                        params={child.route.params}
                        search={child.route.search}
                        state={child.route.state}
                        preload={child.route.preload}
                        activeOptions={child.route.activeOptions}
                        // activeProps={child.route.activeProps}
                        // inactiveProps={child.route.inactiveProps}
                        selected={Boolean(
                          matchRoute(child.route) && selectedCollection,
                        )}
                        disabled={child.disabled}
                        sx={{ pl: 4 }}
                      >
                        <ListItemIcon sx={{ minWidth: 36 }}>
                          {child.icon}
                        </ListItemIcon>
                        <ListItemText primary={child.text} />
                      </RouterListItemButton>
                    </ListItem>
                  </Collapse>
                ))
              : null}
          </Fragment>
        ))}
      </List>
      <List dense>
        {secondaryListItems.map((item, index) => (
          <ListItem key={index} disablePadding sx={{ display: 'block' }}>
            <RouterListItemButton
              // to={item.route.to}
              // selected={Boolean(matchRoute({ to: item.route.to }))}
              {...item.route}
            >
              <ListItemIcon sx={{ minWidth: 36 }}>{item.icon}</ListItemIcon>
              <ListItemText
                primary={
                  <>
                    {`${item.text}`}
                    {item.textEndIcon || null}
                  </>
                }
                slotProps={{
                  primary: {
                    component: 'div',
                    sx: {
                      display: 'flex',
                      alignItems: 'center',
                    },
                  },
                }}
              />
            </RouterListItemButton>
          </ListItem>
        ))}
      </List>
    </Stack>
  );
}
