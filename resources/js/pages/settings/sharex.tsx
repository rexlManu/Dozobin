import { usePage } from '@inertiajs/react';
import { DownloadSimple } from '@phosphor-icons/react';
import { useMemo } from 'react';
import { AppProviders } from '@/components/app-providers';
import { CopyButton } from '@/components/copy-button';
import { SettingsCard, SettingsLayout } from '@/components/settings-layout';
import { Button } from '@/components/ui/button';
import { useOrigin } from '@/hooks/use-origin';
import { maskApiToken } from '@/lib/api-token';
import { downloadText } from '@/lib/download';
import { Link } from '@/lib/navigation';
import type { SharedPageProps } from '@/types';

function SharexContent() {
    const account = usePage<SharedPageProps>().props.auth.user;
    const origin = useOrigin();

    const token = account?.tokens.find((t) => !t.revoked);

    const sharexConfig = useMemo(() => {
        return JSON.stringify(
            {
                Version: '17.0.0',
                Name: 'Dozobin',
                DestinationType: 'ImageUploader, TextUploader, FileUploader',
                RequestMethod: 'POST',
                RequestURL: `${origin}/api/v1/shares`,
                Headers: {
                    Authorization: `Bearer ${token ? maskApiToken(token.secret) : '<api token>'}`,
                },
                Body: 'MultipartFormData',
                FileFormName: 'file',
                Arguments: { expiration: account?.defaultExpiration ?? '7d' },
                URL: '{json:url}',
                DeletionURL: '{json:delete_url}',
            },
            null,
            2,
        );
    }, [account?.defaultExpiration, token, origin]);

    if (!account) {
        return null;
    }

    return (
        <SettingsCard
            title="ShareX"
            description="ShareX uploads through the API with one of your tokens. Each upload becomes a regular File Share."
        >
            <div className="overflow-hidden rounded-lg border border-border bg-sunken">
                <div className="flex flex-wrap items-center gap-2 border-b border-border py-2 pr-2 pl-4">
                    <p className="mr-auto font-mono text-[13px] text-muted-foreground">
                        dozobin.sxcu
                    </p>
                    <div className="flex gap-2">
                        <CopyButton
                            value={sharexConfig}
                            variant="ghost"
                            size="sm"
                            label="Copy config"
                        />
                        <Button
                            size="sm"
                            onClick={() =>
                                downloadText(sharexConfig, 'dozobin.sxcu')
                            }
                        >
                            <DownloadSimple /> Download
                        </Button>
                    </div>
                </div>
                <pre className="scrollbar-slim overflow-x-auto px-4 py-3.5 font-mono text-[13px] leading-[1.7]">
                    {sharexConfig}
                </pre>
            </div>
            <p className="text-[14px] text-muted-foreground">
                {token ? (
                    'The token is masked here. Put a real token in the Authorization header before you import the file.'
                ) : (
                    <>
                        You have no active token.{' '}
                        <Link
                            to="/settings/tokens"
                            className="font-bold text-foreground underline decoration-border-strong underline-offset-4"
                        >
                            Create an API token
                        </Link>{' '}
                        and put it in the Authorization header before you import
                        the file.
                    </>
                )}
            </p>
        </SettingsCard>
    );
}

export default function SharexPage() {
    return (
        <AppProviders>
            <SettingsLayout>
                <SharexContent />
            </SettingsLayout>
        </AppProviders>
    );
}
